import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  PlusCircle,
  Ticket,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle
} from "lucide-react";
import { TicketsList } from "@/components/tickets-list";
import dashboardHero from "@/assets/dashboard-hero.jpg";
import { useEffect, useMemo, useState } from "react";
import { useAuthFetch } from "@/lib/auth-fetch";
import { useToast } from "@/hooks/use-toast";
import React, { lazy } from 'react';
import { useNavigate } from "react-router-dom";
const LazyTicketsChart = lazy(() => import('@/components/tickets-chart').then(m => ({ default: m.TicketsChart })));
const ChartFallback = () => <div className="text-sm text-muted-foreground">Carregando gráfico...</div>;

type SummaryResponse = {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  low: number;
  medium: number;
  high: number;
  urgent: number;
  recent: Array<{
    id: string;
    code: string;
    title: string;
    status: string;
    priority: string;
    createdAt: string;
  }>;
  last7Days: Array<{ date: string; count: number }>;
  assigned?: Array<{
    id: string;
    code: string;
    title: string;
    status: string;
    priority: string;
    createdAt: string;
  }>;
};

export function TicketsDashboard() {
  const navigate = useNavigate();
  const authFetch = useAuthFetch();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [assigned, setAssigned] = useState<SummaryResponse["assigned"]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        // Monta base URL robustamente
        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
        const trimmed = rawBase.replace(/\/$/, '');
        const base = trimmed || window.location.origin; // fallback para mesma origem
        const summaryUrl = /\/api$/i.test(base) ? `${base}/Tickets/summary` : `${base}/api/Tickets/summary`;
        const assignedUrl = /\/api$/i.test(base) ? `${base}/Tickets/assigned/my` : `${base}/api/Tickets/assigned/my`;
        const [res, assignedRes] = await Promise.all([authFetch(summaryUrl), authFetch(assignedUrl)]);
        if (!res.ok) {
          const text = await res.text();
          // Se veio HTML, provavelmente está apontando para index.html ou 404 não API
          if (text.startsWith('<')) throw new Error(`Resposta inválida (status ${res.status}) — verifique VITE_API_URL. Corpo inicia com '<'.`);
          throw new Error(`Erro ao carregar dashboard (${res.status}) ${text.slice(0,120)}`);
        }
        if (assignedRes.ok) {
          try {
            const aJson = await assignedRes.json();
            if (Array.isArray(aJson)) setAssigned(aJson as any);
          } catch { /* The response body may not contain JSON. */ }
        }
        const contentType = res.headers.get('content-type') || '';
        if (!/application\/json/i.test(contentType)) {
          const snippet = (await res.text()).slice(0,120);
            throw new Error(`Esperado JSON, recebido '${contentType || 'desconhecido'}'. Trecho: ${snippet}`);
        }
        const json: SummaryResponse = await res.json();
        if (!cancelled) setData(json);
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message ?? "Erro inesperado");
          toast({ title: "Falha ao carregar dashboard", description: e.message, variant: "destructive" });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [authFetch, toast]);

  const recentTickets = useMemo(() => {
    if (!data) return [];
    return data.recent.map(t => ({
      id: t.id, // we navigate by id
      title: t.title,
      status: t.status.toLowerCase() as 'open' | 'progress' | 'resolved' | 'closed',
      priority: t.priority.toLowerCase() as 'low' | 'medium' | 'high' | 'urgent',
      assignee: undefined, // not returned yet
      created: t.createdAt,
      lastUpdate: t.createdAt,
      code: t.code,
      createdBy: '—'
    }));
  }, [data]);

  const stats = data;
  const assignedTickets = useMemo(() => {
    if (!assigned) return [] as any[];
    return assigned
      .filter(t => t.status.toLowerCase() !== 'closed')
      .map(t => ({
        id: t.id,
        title: t.title,
        status: t.status.toLowerCase() as 'open' | 'progress' | 'resolved' | 'closed',
        priority: t.priority.toLowerCase() as 'low' | 'medium' | 'high' | 'urgent',
        assignee: undefined,
        created: t.createdAt,
        lastUpdate: t.createdAt,
        code: t.code,
        createdBy: '—'
      }));
  }, [assigned]);
  const chartData = useMemo(() => {
    if(!data) return [];
    return data.last7Days.map(d => ({
      // assume backend date is ISO; keep only date part for axis label
      date: new Date(d.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      count: d.count
    }));
  }, [data]);

  const [chartVisible, setChartVisible] = useState(false);
  const chartRef = React.useRef<HTMLDivElement | null>(null);

  // Observe when chart container enters viewport
  useEffect(() => {
    if (chartVisible) return; // already
    const el = chartRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          setChartVisible(true);
          obs.disconnect();
        }
      });
    }, { rootMargin: '100px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [chartVisible]);

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary to-status-progress p-8 text-white">
        <div className="absolute inset-0 opacity-20">
          <img
            src={dashboardHero}
            alt="Dashboard illustration"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <SidebarTrigger showOnlyWhenCollapsed={false} className="text-white hover:bg-white/20" />
              <div>
                <h1 className="text-3xl font-bold tracking-tight mb-2">Dashboard</h1>
                <p className="text-white/90 text-lg">
                  Visão geral dos seus tickets e estatísticas em tempo real
                </p>
              </div>
            </div>
            <Button className="bg-white text-primary hover:bg-white/90 gap-2" onClick={()=> navigate('/tickets/new')}>
              <PlusCircle className="h-4 w-4" />
              Novo Ticket
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="text-sm text-red-500">{error}</div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center space-y-0 pb-2 gap-2">
            <Ticket className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-medium">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "-" : stats?.total ?? 0}</div>
            <p className="text-xs text-muted-foreground">tickets no sistema</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center space-y-0 pb-2 gap-2">
            <Clock className="h-4 w-4 text-status-open" />
            <CardTitle className="text-sm font-medium">Abertos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-status-open">{loading ? "-" : stats?.open ?? 0}</div>
            <p className="text-xs text-muted-foreground">aguardando atendimento</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center space-y-0 pb-2 gap-2">
            <Clock className="h-4 w-4 text-status-progress" />
            <CardTitle className="text-sm font-medium">Em Andamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-status-progress">{loading ? "-" : stats?.inProgress ?? 0}</div>
            <p className="text-xs text-muted-foreground">sendo processados</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center space-y-0 pb-2 gap-2">
            <CheckCircle className="h-4 w-4 text-status-resolved" />
            <CardTitle className="text-sm font-medium">Resolvidos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-status-resolved">{loading ? "-" : stats?.resolved ?? 0}</div>
            <p className="text-xs text-muted-foreground">aguardando confirmação</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center space-y-0 pb-2 gap-2">
            <XCircle className="h-4 w-4 text-status-closed" />
            <CardTitle className="text-sm font-medium">Fechados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-status-closed">{loading ? "-" : stats?.closed ?? 0}</div>
            <p className="text-xs text-muted-foreground">finalizados</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center space-y-0 pb-2 gap-2">
            <AlertTriangle className="h-4 w-4 text-status-urgent" />
            <CardTitle className="text-sm font-medium">Urgentes</CardTitle>
          </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold text-status-urgent">{loading ? "-" : stats?.urgent ?? 0}</div>
            <p className="text-xs text-muted-foreground">alta prioridade</p>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Tickets Full Width */}
      <Card>
        <CardHeader>
          <CardTitle>Meus Tickets Atribuídos</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-sm text-muted-foreground">Carregando...</div>
          ) : assignedTickets.length === 0 ? (
            <div className="text-sm text-muted-foreground">Nenhum ticket atribuído.</div>
          ) : (
            <TicketsList tickets={assignedTickets} showActions={false} compact showCopyCode quickMenuOnly />
          )}
        </CardContent>
      </Card>

      {/* (Chart moved to end) */}

  {/* Recent and Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Tickets Recentes</CardTitle>
          </CardHeader>
            <CardContent>
            {loading ? (
              <div className="text-sm text-muted-foreground">Carregando...</div>
            ) : recentTickets.length === 0 ? (
              <div className="text-sm text-muted-foreground">Nenhum ticket recente.</div>
            ) : (
              <TicketsList tickets={recentTickets} showActions={false} compact showCopyCode quickMenuOnly />
            )}
          </CardContent>
        </Card>
        {/* Assigned card removed from side column */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button className="w-full justify-start gap-2" variant="outline" onClick={()=> navigate('/tickets/new')}>
              <PlusCircle className="h-4 w-4" />
              Criar Novo Ticket
            </Button>
            <Button className="w-full justify-start gap-2" variant="outline" onClick={()=> navigate('/tickets')}>
              <Ticket className="h-4 w-4" />
              Ver Todos os Tickets
            </Button>
            <Button className="w-full justify-start gap-2" variant="outline" onClick={()=> navigate('/tickets?priority=Urgent')}>
              <AlertTriangle className="h-4 w-4" />
              Tickets Urgentes
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Full-width Chart at Bottom (lazy) */}
      <Card ref={chartRef}>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Criações últimos 7 dias</CardTitle>
        </CardHeader>
        <CardContent className="h-[360px] md:h-[420px]">
          {loading ? (
            <div className="text-sm text-muted-foreground">Carregando...</div>
          ) : !chartVisible ? (
            <div className="text-sm text-muted-foreground">Rolhe para carregar o gráfico…</div>
          ) : (
            <React.Suspense fallback={<ChartFallback />}> 
              <LazyTicketsChart data={chartData} />
            </React.Suspense>
          )}
        </CardContent>
      </Card>
    </div>
  );
}