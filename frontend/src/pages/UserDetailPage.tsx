import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Calendar, ArrowLeft, Hash, Loader2, Filter, Clock } from 'lucide-react';
import Pagination from '@/components/pagination';
import { useAuthFetch } from '@/lib/auth-fetch';
import { useToast } from '@/hooks/use-toast';

interface AccountDetailResponse {
  id: string; name: string; email: string; status: string; isAdmin: boolean; createdAt: string;
}
interface HistoryItem {
  ticketId: string; ticketCode?: string; ticketTitle?: string; ticketStatus?: string; ticketPriority?: string;
  action: string; actionLabel: string; description: string; createdAt: string;
}

export default function UserDetailPage(){
  const { id } = useParams();
  const navigate = useNavigate();
  const authFetch = useAuthFetch();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<AccountDetailResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [histPage, setHistPage] = useState(1);
  const [histPageSize, setHistPageSize] = useState(20);
  const [histTotal, setHistTotal] = useState(0);
  const [histLoading, setHistLoading] = useState(false);
  // filters
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(()=>{ if(!id) return; (async()=>{
    setLoading(true);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const base = rawBase.replace(/\/$/, '') || window.location.origin;
      const url = /\/api$/i.test(base) ? `${base}/Accounts/${id}` : `${base}/api/Accounts/${id}`;
      const res = await authFetch(url);
      if(!res.ok) throw new Error('Falha ao carregar usuário');
      const json = await res.json();
      setUser(json);
    } catch(e:any){ toast({ title:'Erro', description:e.message, variant:'destructive' }); }
    finally { setLoading(false); }
  })(); }, [id, authFetch, toast]);

  const fetchHistory = async(page = histPage, pageSize = histPageSize) => {
    if(!id) return;
    setHistLoading(true);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const base = rawBase.replace(/\/$/, '') || window.location.origin;
      const core = /\/api$/i.test(base) ? `${base}/Accounts/${id}/history` : `${base}/api/Accounts/${id}/history`;
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if(actionFilter) params.append('action', actionFilter);
      if(fromDate) params.append('from', fromDate + 'T00:00:00Z');
      if(toDate) params.append('to', toDate + 'T23:59:59Z');
      const res = await authFetch(`${core}?${params.toString()}`);
      if(!res.ok) throw new Error('Falha ao carregar histórico');
      const json = await res.json();
      const payload = json.data || json;
      const items = payload.items || payload.Items || [];
      setHistory(items);
      setHistTotal(payload.total || items.length);
      setHistPage(page); setHistPageSize(pageSize);
    } catch(e:any){ toast({ title:'Erro', description:e.message, variant:'destructive' }); }
    finally { setHistLoading(false); }
  };

  useEffect(()=>{ fetchHistory(1, histPageSize); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionFilter, fromDate, toDate, id]);

  const formatDate = (d:string) => new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
  const formatDateTime = (d:string) => new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit', hour:'2-digit', minute:'2-digit'});

  return (
    <SidebarProvider>
      <div className='min-h-screen flex w-full bg-background'>
        <AppSidebar />
        <main className='flex-1'>
          <div className='flex-1 space-y-6 p-6'>
            <div className='flex items-center gap-3'>
              <Button variant='ghost' size='sm' onClick={()=> navigate('/users')} className='gap-1'>
                <ArrowLeft className='h-4 w-4'/> Voltar
              </Button>
              <h1 className='text-2xl font-bold tracking-tight'>Perfil do Usuário</h1>
            </div>

            <Card>
              <CardHeader className='pb-2'>
                <CardTitle className='text-lg'>Informações Gerais</CardTitle>
              </CardHeader>
              <CardContent className='text-sm grid gap-4 md:grid-cols-2'>
                {loading && <div className='text-muted-foreground'>Carregando...</div>}
                {!loading && user && (
                  <>
                    <div>
                      <div className='text-[10px] uppercase text-muted-foreground mb-1'>Nome</div>
                      <div className='font-medium'>{user.name}</div>
                    </div>
                    <div>
                      <div className='text-[10px] uppercase text-muted-foreground mb-1'>Email</div>
                      <div className='flex items-center gap-2 text-sm'><Mail className='h-3 w-3'/>{user.email}</div>
                    </div>
                    <div className='flex items-center gap-2'>
                      {user.isAdmin && <Badge variant='outline'>Admin</Badge>}
                      {user.status && user.status.toLowerCase() !== 'active' && (
                        <Badge variant='outline' className='bg-muted text-muted-foreground'>{user.status}</Badge>
                      )}
                    </div>
                    <div>
                      <div className='text-[10px] uppercase text-muted-foreground mb-1'>Criado em</div>
                      <div className='flex items-center gap-1'><Calendar className='h-3 w-3'/>{formatDate(user.createdAt)}</div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Histórico */}
            <Card>
              <CardHeader className='pb-2'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2 text-xs uppercase text-muted-foreground'>
                    <Clock className='h-3 w-3'/> Histórico de Ações
                  </div>
                </div>
                <div className='mt-4 grid grid-cols-1 md:grid-cols-8 gap-4 text-xs'>
                  <div className='col-span-1 md:col-span-3 flex flex-col gap-1'>
                    <label className='text-[10px] text-muted-foreground flex items-center gap-1'>
                      <Filter className='h-3 w-3'/> Ação
                    </label>
                    <select value={actionFilter} onChange={e=> { setHistPage(1); setActionFilter(e.target.value); }} className='h-8 text-xs border rounded px-2 bg-background w-full'>
                      <option value=''>Todas Ações</option>
                      <option value='Created'>Criado</option>
                      <option value='StatusChanged'>Status Alterado</option>
                      <option value='PriorityChanged'>Prioridade Alterada</option>
                      <option value='Assigned'>Atribuído</option>
                      <option value='Unassigned'>Desatribuído</option>
                      <option value='Commented'>Comentado</option>
                      <option value='Edited'>Editado</option>
                      <option value='AttachmentAdded'>Anexo Adicionado</option>
                      <option value='AttachmentRemoved'>Anexo Removido</option>
                      <option value='Reopened'>Reaberto</option>
                      <option value='Closed'>Fechado</option>
                    </select>
                  </div>
                  <div className='col-span-1 md:col-span-2 flex flex-col gap-1'>
                    <label className='text-[10px] text-muted-foreground'>De</label>
                    <input type='date' value={fromDate} onChange={e=> { setHistPage(1); setFromDate(e.target.value); }} className='h-8 text-xs border rounded px-2 bg-background'/>
                  </div>
                  <div className='col-span-1 md:col-span-2 flex flex-col gap-1'>
                    <label className='text-[10px] text-muted-foreground'>Até</label>
                    <input type='date' value={toDate} onChange={e=> { setHistPage(1); setToDate(e.target.value); }} className='h-8 text-xs border rounded px-2 bg-background'/>
                  </div>
                  <div className='col-span-1 md:col-span-1 flex items-end'>
                    <Button type='button' variant='ghost' className='h-8 text-xs px-2' onClick={()=> { setActionFilter(''); setFromDate(''); setToDate(''); setHistPage(1); }}>Limpar</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {histLoading && <div className='flex items-center gap-2 text-xs text-muted-foreground mb-2'><Loader2 className='h-3 w-3 animate-spin'/>Carregando...</div>}
                {history.length === 0 && !histLoading && <div className='text-xs text-muted-foreground'>Nenhuma ação encontrada.</div>}
                {history.length > 0 && (
                  <ul className='divide-y border rounded-md overflow-hidden'>
                    {history.map(h=> (
                      <li key={h.ticketId + h.createdAt} className='p-3 hover:bg-muted/40 text-sm flex flex-col gap-1'>
                        <div className='flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
                          <button onClick={()=> navigate(`/tickets/${h.ticketId}`)} className='inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded border bg-muted/40 hover:bg-primary/10 hover:text-primary transition-colors'>
                            <Hash className='h-3 w-3'/>{h.ticketCode || h.ticketId.slice(0,8)}
                          </button>
                          <span>{formatDateTime(h.createdAt)}</span>
                          <span className='uppercase tracking-wide font-semibold'>{h.actionLabel || h.action}</span>
                          {h.ticketStatus && <span className='text-[10px] rounded px-1.5 py-0.5 bg-muted'>{h.ticketStatus}</span>}
                          {h.ticketPriority && <span className='text-[10px] rounded px-1.5 py-0.5 bg-muted/70'>{h.ticketPriority}</span>}
                        </div>
                        {h.ticketTitle && <div className='text-[11px] text-muted-foreground line-clamp-1'>{h.ticketTitle}</div>}
                        <div>{h.description}</div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className='mt-4'>
                  <Pagination
                    page={histPage}
                    pageSize={histPageSize}
                    total={histTotal}
                    isLoading={histLoading}
                    onPageChange={(p)=> fetchHistory(p, histPageSize)}
                    onPageSizeChange={(s)=> fetchHistory(1, s)}
                    pageSizeOptions={[10,20,50]}
                    layout='inline'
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
