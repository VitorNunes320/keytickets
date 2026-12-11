import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Filter,
  Calendar,
  User,
  FileText,
  Clock,
  ArrowRight,
  MessageSquare,
  CheckCircle,
  AlertTriangle,
  UserPlus
} from "lucide-react";
import { Pagination } from "@/components/pagination";

interface HistoryItemApi {
  id: string;
  ticketId: string;
  ticketCode?: string | null;
  action: string; // backend enum name e.g. Created, StatusChanged
  description: string;
  oldValue?: string | null;
  newValue?: string | null;
  createdByAccountId: number;
  createdByName?: string | null;
  createdAt: string;
}

interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface AppResult<T> {
  success: boolean;
  messages?: string[];
  data: T;
}

const ACTION_META: Record<string, { label: string; icon: any; color: string }> = {
  Created: { label: 'Ticket criado', icon: FileText, color: 'text-status-open' },
  StatusChanged: { label: 'Status alterado', icon: ArrowRight, color: 'text-status-progress' },
  PriorityChanged: { label: 'Prioridade alterada', icon: AlertTriangle, color: 'text-status-urgent' },
  Assigned: { label: 'Ticket atribuído', icon: UserPlus, color: 'text-muted-foreground' },
  CommentAdded: { label: 'Comentário adicionado', icon: MessageSquare, color: 'text-primary' },
  CategoryChanged: { label: 'Categoria alterada', icon: Calendar, color: 'text-muted-foreground' },
  Updated: { label: 'Ticket atualizado', icon: CheckCircle, color: 'text-status-resolved' },
  Deleted: { label: 'Ticket deletado', icon: AlertTriangle, color: 'text-destructive' }
};

function mapAction(action: string) {
  return ACTION_META[action] || { label: action, icon: FileText, color: 'text-muted-foreground' };
}

export default function HistoryPage() {
  const { toast } = useToast();
  const { accessToken } = useAuth();
  const [items, setItems] = useState<HistoryItemApi[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');
  // Mostrar tudo por padrão para não esconder ações
  const [period, setPeriod] = useState<string>('all');
  const debounceRef = useRef<number | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const baseApi = ((import.meta.env.VITE_API_URL as string | undefined) || '').replace(/\/$/, '');
  const historyUrl = /\/api$/i.test(baseApi) ? `${baseApi}/TicketHistory` : `${baseApi}/api/TicketHistory`;

  const load = useCallback(async (targetPage?: number) => {
    if (loading) return;
    if (!accessToken) return;
    setLoading(true);
    try {
      const p = targetPage || page;
      const params = new URLSearchParams();
      params.set('page', p.toString());
      params.set('pageSize', pageSize.toString());
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (period && period !== 'all') params.set('period', period);
      if (actionFilter && actionFilter !== 'all') params.set('action', actionFilter);
      const res = await fetch(`${historyUrl}?${params.toString()}`, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!res.ok) throw new Error('Falha ao carregar histórico');
      const json: AppResult<PagedResult<HistoryItemApi>> | PagedResult<HistoryItemApi> = await res.json();
      const payload = (json as any).data ? (json as any).data : json;
      setItems(payload.items);
      setTotal(payload.total);
    } catch (e: any) {
      console.error(e);
      toast({ variant: 'destructive', title: 'Erro', description: e.message || 'Erro ao carregar histórico' });
    } finally {
      setLoading(false);
    }
  }, [loading, page, pageSize, debouncedSearch, period, actionFilter, historyUrl, toast, accessToken]);

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => setDebouncedSearch(search.trim()), 500);
  }, [search]);

  // Reload on filters / search change
  useEffect(() => {
    setPage(1);
    load(1);
  }, [debouncedSearch, period, actionFilter, pageSize]);

  // Initial load
  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Quando page muda carregar página correspondente
  useEffect(() => { load(page); }, [page]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <main className="flex-1">
          <div className="flex-1 space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <SidebarTrigger showOnlyWhenCollapsed={false} />
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Histórico</h1>
                  <p className="text-muted-foreground">
                    Acompanhe todas as atividades e mudanças nos tickets
                  </p>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar no histórico..."
                  className="pl-9"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <Select value={actionFilter} onValueChange={v => { setActionFilter(v); }}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Tipo de Ação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Ações</SelectItem>
                  <SelectItem value="Created">Criação</SelectItem>
                  <SelectItem value="StatusChanged">Mudança de Status</SelectItem>
                  <SelectItem value="CommentAdded">Comentários</SelectItem>
                  <SelectItem value="Assigned">Atribuições</SelectItem>
                  <SelectItem value="PriorityChanged">Prioridade</SelectItem>
                  <SelectItem value="CategoryChanged">Categoria</SelectItem>
                  <SelectItem value="Updated">Atualizações</SelectItem>
                  <SelectItem value="Deleted">Remoções</SelectItem>
                </SelectContent>
              </Select>
              <Select value={period} onValueChange={v => setPeriod(v)}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Período" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Hoje</SelectItem>
                  <SelectItem value="week">Esta Semana</SelectItem>
                  <SelectItem value="month">Este Mês</SelectItem>
                  <SelectItem value="all">Todo Período</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* History Timeline */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Linha do Tempo de Atividades</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {items.map((item, index) => {
                    const meta = mapAction(item.action);
                    const Icon = meta.icon;
                    return (
                      <div key={item.id} className="flex gap-4 pb-4 border-b last:border-b-0">
                        <div className="flex flex-col items-center">
                          <div className={`p-2 rounded-full bg-muted ${meta.color}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          {index < items.length - 1 && (
                            <div className="w-px h-8 bg-border mt-2" />
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs font-mono">
                                {item.ticketCode || item.ticketId}
                              </Badge>
                              <span className="font-medium text-sm">
                                {meta.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span>{formatDate(item.createdAt)}</span>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground break-words">
                            {item.description}
                          </p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <User className="h-3 w-3" />
                            <span>por {item.createdByName || '—'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {items.length === 0 && !loading && (
                    <div className="text-center text-sm text-muted-foreground py-6">
                      Nenhum registro encontrado.
                    </div>
                  )}
                  {loading && (
                    <div className="text-center text-sm text-muted-foreground py-4">Carregando...</div>
                  )}
                </div>
                <div className="mt-6 border-t pt-4">
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    total={total}
                    isLoading={loading}
                    onPageChange={(p)=> setPage(p)}
                    onPageSizeChange={(s)=> { setPageSize(s); setPage(1); }}
                    pageSizeOptions={[10,20,50]}
                    layout="inline"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}