import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"; // still used for list container
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, UserPlus, MoreHorizontal, Mail, Calendar } from "lucide-react";
import { Pagination } from "@/components/pagination";
import { useAuthFetch } from "@/lib/auth-fetch";
import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { CreateUserDialog } from "@/components/create-user-dialog";
import { EditUserDialog } from "@/components/edit-user-dialog";
// ViewUserDialog removed in favor of dedicated route /users/:id
import { useNavigate } from 'react-router-dom';

interface AccountListItem {
  id: string;
  name: string;
  email: string;
  status: string;
  isAdmin: boolean;
  createdAt: string;
}

interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

const roleColors: Record<string,string> = {
  admin: "bg-status-urgent-bg text-status-urgent border-status-urgent/20",
  customer: "bg-status-progress-bg text-status-progress border-status-progress/20",
  user: "bg-status-closed-bg text-status-closed border-status-closed/20"
};

export default function UsersPage() {
  const authFetch = useAuthFetch();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PagedResult<AccountListItem> | null>(null);
  const [typingTimer, setTypingTimer] = useState<number | null>(null);
  // Dialog state placeholders (to be implemented)
  const [createOpen, setCreateOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  // modal removed -> using route navigation
  const navigate = useNavigate();

  const formatDate = (d: string) => new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
  const getInitials = (name: string) => name.split(' ').map(n=>n[0]).join('').toUpperCase();

  const fetchUsers = async (p = page) => {
    try {
      setLoading(true);
      setError(null);
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const trimmed = rawBase.replace(/\/$/, '');
      const base = trimmed || window.location.origin;
      const url = /\/api$/i.test(base) ? `${base}/Accounts` : `${base}/api/Accounts`;
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (role && role !== 'all') params.set('role', role);
      if (status && status !== 'all') params.set('status', status);
      params.set('page', p.toString());
      params.set('pageSize', pageSize.toString());
      const res = await authFetch(`${url}?${params.toString()}`);
      if (!res.ok) throw new Error(`Erro (${res.status}) carregando usuários`);
      const json = await res.json();
      const payload = json.data || json;
      setData(payload as PagedResult<AccountListItem>);
    } catch (e: any) {
      setError(e.message);
      toast({ title: 'Falha ao carregar usuários', description: e.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  // Debounce para busca
  useEffect(() => {
    if (typingTimer) window.clearTimeout(typingTimer);
    const t = window.setTimeout(() => { setPage(1); fetchUsers(1); }, 500);
    setTypingTimer(t);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Recarrega em filtro/ página
  useEffect(() => { fetchUsers(page); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, status, page]);

  useEffect(() => { fetchUsers(1); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const users = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  // Removed stats cards; activeUsers no longer needed

  const handleRefresh = useCallback(() => {
    fetchUsers(1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close edit/view when list refresh occurs if user removed (future logic placeholder)
  useEffect(()=>{
    if(editUserId && !users.find(u=>u.id===editUserId)) setEditUserId(null);
  }, [users, editUserId]);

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
                  <h1 className="text-3xl font-bold tracking-tight">Usuários</h1>
                  <p className="text-muted-foreground">Gerencie usuários e permissões do sistema</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button className="gap-2" onClick={()=> setCreateOpen(true)}>
                  <UserPlus className="h-4 w-4" />
                  Novo Usuário
                </Button>
              </div>
            </div>

            {/* Stats cards removed as requested */}

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar usuários..." className="pl-9" value={search} onChange={e=>setSearch(e.target.value)} />
              </div>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Função" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="usuario">Usuário</SelectItem>
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="inactive">Inativo</SelectItem>
                  <SelectItem value="deleted">Deletado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Users List */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Lista de Usuários</CardTitle>
                  <div className="text-xs text-muted-foreground">{loading ? 'Carregando...' : `${total} encontrados`}</div>
                </div>
              </CardHeader>
              <CardContent>
                {error && <div className="text-sm text-red-500 mb-4">{error}</div>}
                <div className="space-y-4">
                  {loading && users.length === 0 && <div className="text-sm text-muted-foreground">Carregando usuários...</div>}
                  {!loading && users.length === 0 && <div className="text-sm text-muted-foreground">Nenhum usuário encontrado.</div>}
                  {users.map(user => (
                    <div key={user.id} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:shadow-md transition-all duration-200">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src="" alt={user.name} />
                          <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{user.name}</h3>
                            {user.isAdmin && <Badge variant="outline" className={roleColors['admin']}>Admin</Badge>}
                            {user.status !== 'active' && <Badge variant="outline" className="bg-muted text-muted-foreground">{user.status}</Badge>}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{user.email}</span>
                            <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Criado: {formatDate(user.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={()=> navigate(`/users/${user.id}`)}>Ver Perfil</DropdownMenuItem>
                          <DropdownMenuItem onClick={()=> setEditUserId(user.id)}>Editar Usuário</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
                <div className="mt-6 border-t pt-4">
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    total={total}
                    isLoading={loading}
                    onPageChange={(p)=> setPage(p)}
                    onPageSizeChange={(s)=> { setPageSize(s); setPage(1); }}
                    pageSizeOptions={[5,10,20,50]}
                    layout="inline"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
        {/* Dialogs */}
        <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={handleRefresh} />
        <EditUserDialog open={!!editUserId} userId={editUserId} onOpenChange={(v)=>{ if(!v) setEditUserId(null); else setEditUserId(editUserId); }} onUpdated={handleRefresh} />
  {/* User detail modal removed; using navigation */}
      </div>
    </SidebarProvider>
  );
}