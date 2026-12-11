import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TicketsList } from "@/components/tickets-list";
import { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from 'react-router-dom';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandList, CommandGroup, CommandItem, CommandEmpty, CommandInput } from '@/components/ui/command';
import { ChevronsUpDown, Check, X } from 'lucide-react';
import { fetchAssignableAccounts, AccountListItem } from '@/lib/accounts-api';
import { cn } from '@/lib/utils';
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";
import { PlusCircle, Search, Filter } from "lucide-react";
import { Pagination } from "@/components/pagination";

type UITicket = {
  id: string;
  code: string;
  title: string;
  status: "open" | "progress" | "resolved" | "closed";
  priority: "low" | "medium" | "high" | "urgent";
  assignee: string;
  createdBy: string;
  category?: string | null;
  created: string;
  lastUpdate: string;
};

function mapStatus(s: string): UITicket["status"] {
  switch (s) {
    case "InProgress": return "progress";
    case "Resolved": return "resolved";
    case "Closed": return "closed";
    default: return "open";
  }
}
function mapPriority(p: string): UITicket["priority"] {
  switch (p) {
    case "Low": return "low";
    case "High": return "high";
    case "Urgent": return "urgent";
    default: return "medium";
  }
}

export default function TicketsPage() {
  const { accessToken } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<UITicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all"|"open"|"progress"|"resolved"|"closed">("all");
  const [priorityFilter, setPriorityFilter] = useState<"all"|"low"|"medium"|"high"|"urgent">("all");
  // Assigned-to filter now stores email (string) instead of numeric id
  const [assignedToEmail, setAssignedToEmail] = useState<string | null>(null);
  const debounceTimer = useRef<number | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);

  // Assignee autocomplete state
  const [assigneePopoverOpen, setAssigneePopoverOpen] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [assigneeDebounced, setAssigneeDebounced] = useState('');
  const assigneeDebounceRef = useRef<number | null>(null);
  const [assigneeLoading, setAssigneeLoading] = useState(false);
  const [assigneePage, setAssigneePage] = useState(1);
  const [assigneeUsers, setAssigneeUsers] = useState<AccountListItem[]>([]);
  const [assigneeHasMore, setAssigneeHasMore] = useState(false);
  const [assigneeSelected, setAssigneeSelected] = useState<AccountListItem | null>(null);

  // Debounce de busca
  useEffect(() => {
    if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    debounceTimer.current = window.setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 450);
    return () => { if (debounceTimer.current) window.clearTimeout(debounceTimer.current); };
  }, [searchTerm]);

  // Debounce assignee search
  useEffect(() => {
    if (assigneeDebounceRef.current) window.clearTimeout(assigneeDebounceRef.current);
    assigneeDebounceRef.current = window.setTimeout(() => setAssigneeDebounced(assigneeSearch.trim()), 300);
    return () => { if (assigneeDebounceRef.current) window.clearTimeout(assigneeDebounceRef.current); };
  }, [assigneeSearch]);

  // Load users for assignee popover
  useEffect(() => {
    let active = true;
    (async () => {
      if (!assigneePopoverOpen || !accessToken) return;
      setAssigneeLoading(true);
      try {
        const result = await fetchAssignableAccounts({ token: accessToken, search: assigneeDebounced, page: assigneePage, pageSize: 10, status: 'active', role: 'all' });
        if (!active) return;
        setAssigneeUsers(prev => assigneePage === 1 ? result.items : [...prev, ...result.items]);
        const totalLoaded = (assigneePage === 1 ? 0 : assigneeUsers.length) + result.items.length;
        setAssigneeHasMore(totalLoaded < result.total);
      } catch {
        /* silent */
      } finally { if (active) setAssigneeLoading(false); }
    })();
    return () => { active = false; };
  }, [assigneePopoverOpen, assigneeDebounced, assigneePage, accessToken]);

  // Reset paging when debounced changes
  useEffect(() => { setAssigneePage(1); }, [assigneeDebounced]);

  // On open reset state
  useEffect(() => { if (!assigneePopoverOpen) { setAssigneeSearch(''); setAssigneeDebounced(''); setAssigneePage(1); setAssigneeUsers([]); } }, [assigneePopoverOpen]);

  // Parse URL query on mount & location change
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const s = params.get('search') || '';
    const status = params.get('status');
    const priority = params.get('priority');
    const p = parseInt(params.get('page') || '1', 10);
    const ps = parseInt(params.get('pageSize') || '20', 10);
  const assignedEmail = params.get('assignedToEmail');
    setSearchTerm(s);
    setDebouncedSearch(s);
    setStatusFilter(status ? (status === 'InProgress' ? 'progress' : status.toLowerCase() as any) : 'all');
    setPriorityFilter(priority ? priority.toLowerCase() as any : 'all');
    setPage(isNaN(p) ? 1 : p);
    setPageSize(isNaN(ps) ? 20 : ps);
    if (assignedEmail) {
      setAssignedToEmail(assignedEmail);
    } else { setAssignedToEmail(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update URL when filters change (except searchTerm immediate, use debouncedSearch)
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (statusFilter !== 'all') { const map: Record<string,string> = { open:'Open', progress:'InProgress', resolved:'Resolved', closed:'Closed' }; params.set('status', map[statusFilter]); }
    if (priorityFilter !== 'all') { const map: Record<string,string> = { low:'Low', medium:'Medium', high:'High', urgent:'Urgent' }; params.set('priority', map[priorityFilter]); }
    if (assigneeSelected?.id) params.set('assignedToAccountId', String(assigneeSelected.id));
    else if (assignedToEmail) params.set('assignedToEmail', assignedToEmail);
    if (page !== 1) params.set('page', String(page));
    if (pageSize !== 20) params.set('pageSize', String(pageSize));
    const qs = params.toString();
    const newUrl = qs ? `?${qs}` : '';
    if (newUrl !== location.search) {
      navigate({ pathname: location.pathname, search: newUrl }, { replace: true });
    }
  }, [debouncedSearch, statusFilter, priorityFilter, assignedToEmail, page, pageSize, navigate, location.pathname, location.search]);

  // If we have an assignedToEmail from URL but assigneeSelected is null, attempt to fetch user to restore display name
  useEffect(() => {
    let active = true;
    (async () => {
      if (!accessToken) return;
      if (!assignedToEmail) return;
      if (assigneeSelected && assigneeSelected.email && assigneeSelected.email.toLowerCase() === assignedToEmail.toLowerCase()) return;
      try {
        const result = await fetchAssignableAccounts({ token: accessToken, search: assignedToEmail, page: 1, pageSize: 1, status: 'active', role: 'all' });
        if (!active) return;
        const match = result.items.find(i => (i.email || '').toLowerCase() === assignedToEmail.toLowerCase());
        if (match) setAssigneeSelected(match);
      } catch { /* silent */ }
    })();
    return () => { active = false; };
  }, [assignedToEmail, accessToken, assigneeSelected]);

  function buildQuery(baseUrl: string) {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (statusFilter !== 'all') {
      // Backend enums: Open, InProgress, Resolved, Closed
      const map: Record<string,string> = { open: 'Open', progress: 'InProgress', resolved: 'Resolved', closed: 'Closed' };
      params.set('status', map[statusFilter]);
    }
    if (priorityFilter !== 'all') {
      // Backend enums: Low, Medium, High, Urgent
      const map: Record<string,string> = { low:'Low', medium:'Medium', high:'High', urgent:'Urgent' };
      params.set('priority', map[priorityFilter]);
    }
    if (assigneeSelected?.id) params.set('assignedToAccountId', String(assigneeSelected.id));
    else if (assignedToEmail) params.set('assignedToEmail', assignedToEmail);
    params.set('page', page.toString());
    params.set('pageSize', pageSize.toString());
    const qs = params.toString();
    return qs ? `${baseUrl}?${qs}` : baseUrl;
  }

  useEffect(() => {
    let active = true;
    (async () => {
      if (!accessToken) return;
      setLoading(true); setError(null);
      try {
        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || "";
        const base = rawBase.replace(/\/$/, "");
        const core = /\/api$/i.test(base) ? `${base}/Tickets` : `${base}/api/Tickets`;
        const url = buildQuery(core);
        const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
        if (!res.ok) throw new Error("Falha ao carregar tickets");
        const json = await res.json();
        // json é PagedResult<TicketListItem>
        const payload = (json?.data && (json.data.items || json.data.Items)) ? json.data : json;
        const items = payload.items || payload.Items || [];
        const mapped: UITicket[] = items.map((t: any) => ({
          id: t.id,
          code: t.code || t.id,
          title: t.title,
          status: mapStatus(t.status),
          priority: mapPriority(t.priority),
          assignee: t.assignedToName || "Não atribuído",
          createdBy: t.createdByName || "—",
          category: t.categoryName || null,
          created: t.createdAt,
          lastUpdate: t.updatedAt || t.createdAt
        }));
        if (active) { setTickets(mapped); setTotal(payload.total || mapped.length); }
      } catch (e: any) {
        if (active) setError(e.message || 'Erro desconhecido');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [accessToken, debouncedSearch, statusFilter, priorityFilter, assignedToEmail, assigneeSelected, page, pageSize]);

  // Reset page when filters/search change
  useEffect(() => { setPage(1); }, [debouncedSearch, statusFilter, priorityFilter, assignedToEmail, assigneeSelected]);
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
                  <h1 className="text-3xl font-bold tracking-tight">Todos os Tickets</h1>
                  <p className="text-muted-foreground">
                    Gerencie e acompanhe todos os tickets do sistema
                  </p>
                </div>
              </div>
              <Button className="gap-2" onClick={() => navigate('/tickets/new')}>
                <PlusCircle className="h-4 w-4" />
                Novo Ticket
              </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Buscar tickets..." 
                  className="pl-9"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={v => setStatusFilter(v as any)}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="open">Aberto</SelectItem>
                  <SelectItem value="progress">Em Andamento</SelectItem>
                  <SelectItem value="resolved">Resolvido</SelectItem>
                  <SelectItem value="closed">Fechado</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={v => setPriorityFilter(v as any)}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Prioridade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas Prioridades</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="low">Baixa</SelectItem>
                </SelectContent>
              </Select>
              {/* Assignee Filter */}
              <Popover open={assigneePopoverOpen} onOpenChange={setAssigneePopoverOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn('w-full sm:w-56 justify-between', !assigneeSelected && 'text-muted-foreground')}>
                    {assigneeSelected
                      ? (assigneeSelected.name ? (assigneeSelected.email ? `${assigneeSelected.name} (${assigneeSelected.email})` : assigneeSelected.name) : (assigneeSelected.email || `#${assigneeSelected.id}`))
                      : (assignedToEmail ? assignedToEmail : 'Responsável')}
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-[var(--radix-popover-trigger-width)]" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput placeholder="Buscar..." value={assigneeSearch} onValueChange={v => setAssigneeSearch(v)} />
                    <CommandList>
                      <CommandEmpty>{assigneeLoading ? 'Carregando...' : 'Nenhum usuário'}</CommandEmpty>
                      <CommandGroup>
                        {(assignedToEmail || assigneeSelected) && (
                          <CommandItem value="__clear" onSelect={() => { setAssignedToEmail(null); setAssigneeSelected(null); setAssigneePopoverOpen(false); }} className="flex items-center gap-2 text-red-600 dark:text-red-400">
                            <X className="h-4 w-4" /> Limpar filtro
                          </CommandItem>
                        )}
                        {assigneeUsers.map(u => {
                          const display = u.name ? (u.email ? `${u.name} (${u.email})` : u.name) : (u.email || String(u.id));
                          const isSelected = assigneeSelected?.id === u.id || (!!assignedToEmail && !!u.email && assignedToEmail.toLowerCase() === u.email.toLowerCase());
                          return (
                            <CommandItem key={u.id} value={String(u.id)} onSelect={() => { setAssignedToEmail(u.email || null); setAssigneeSelected(u); setAssigneePopoverOpen(false); }} className="flex items-center justify-between">
                              <span>{display}</span>
                              {isSelected && <Check className="h-4 w-4 text-primary" />}
                            </CommandItem>
                          );
                        })}
                        {assigneeHasMore && !assigneeLoading && (
                          <CommandItem value="__more" onSelect={() => setAssigneePage(p => p + 1)} className="text-xs justify-center">Carregar mais...</CommandItem>
                        )}
                        {assigneeLoading && (
                          <div className="px-3 py-2 text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="h-3 w-3 animate-spin"/>Atualizando...</div>
                        )}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Tickets List */}
            <div className="bg-card rounded-lg border p-6 min-h-[300px]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">
                  {loading ? 'Carregando...' : `${total} ${total === 1 ? 'ticket encontrado' : 'tickets encontrados'}`}
                </h2>
              </div>
              {error && (
                <Alert variant="destructive" className="mb-4">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {loading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Carregando tickets...</div>
              )}
              {!loading && !error && tickets.length === 0 && (
                <div className="text-sm text-muted-foreground">Nenhum ticket encontrado.</div>
              )}
              {!loading && !error && tickets.length > 0 && (
                <>
                  <TicketsList tickets={tickets} onLocalUpdate={(id, partial) => {
                    setTickets(prev => prev.map(t => t.id === id ? { ...t, ...partial } : t));
                  }} />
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
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}