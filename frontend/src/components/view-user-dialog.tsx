// NOTE: Deprecated component. Replaced by UserDetailPage (/users/:id). Keep temporarily until full removal.
import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Mail, Calendar, Clock, Hash, Loader2, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthFetch } from '@/lib/auth-fetch';
import { useToast } from '@/hooks/use-toast';

interface ViewUserDialogProps {
  userId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ViewUserDialog({ userId, open, onOpenChange }: ViewUserDialogProps){
  const authFetch = useAuthFetch();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [histLoading, setHistLoading] = useState(false);
  const [histPage, setHistPage] = useState(1);
  const [histPageSize, setHistPageSize] = useState(10);
  const [histTotal, setHistTotal] = useState(0);
  const [history, setHistory] = useState<any[]>([]);
  // filters
  const [actionFilter, setActionFilter] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const resetTimer = useRef<number | null>(null);

  useEffect(()=>{
    if(!open || !userId) return;
    (async ()=>{
      setLoading(true);
      try {
        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
        const base = rawBase.replace(/\/$/, '') || window.location.origin;
        const url = /\/api$/i.test(base) ? `${base}/Accounts/${userId}` : `${base}/api/Accounts/${userId}`;
        const res = await authFetch(url);
        if(!res.ok) throw new Error('Falha ao carregar detalhes');
        const json = await res.json();
        setData(json);
        // preview inicial de history (já vem em json.history) - armazenar e preparar paginação
        if(Array.isArray(json.history)){
          setHistory(json.history);
          setHistTotal(Math.max(json.history.length, json.history.length));
        } else {
          setHistory([]);
          setHistTotal(0);
        }
      } catch(err:any){
        toast({ title:'Erro', description: err.message || 'Falha ao carregar', variant:'destructive' });
        onOpenChange(false);
      } finally { setLoading(false); }
    })();
  }, [open, userId, authFetch, toast, onOpenChange]);

  // Fetch paginated history (explicit)
  const fetchHistory = async (page = histPage, pageSize = histPageSize, append = false) => {
    if(!userId) return;
    setHistLoading(true);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const base = rawBase.replace(/\/$/, '') || window.location.origin;
      const core = /\/api$/i.test(base) ? `${base}/Accounts/${userId}/history` : `${base}/api/Accounts/${userId}/history`;
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if(actionFilter) params.append('action', actionFilter);
      if(fromDate) params.append('from', fromDate + 'T00:00:00Z');
      if(toDate) params.append('to', toDate + 'T23:59:59Z');
      const url = `${core}?${params.toString()}`;
      const res = await authFetch(url);
      if(!res.ok) throw new Error('Falha ao carregar histórico');
      const json = await res.json();
      const payload = json.data || json;
      const items = payload.items || payload.Items || [];
      setHistTotal(payload.total || items.length);
      setHistory(prev => append ? [...prev, ...items.filter((i:any)=> !prev.some(p=> p.ticketId===i.ticketId && p.createdAt===i.createdAt))] : items);
      setHistPage(page);
      setHistPageSize(pageSize);
    } catch(err:any){
      toast({ title:'Erro', description: err.message || 'Falha ao carregar histórico', variant:'destructive' });
    } finally { setHistLoading(false); }
  };

  const hasMore = history.length < histTotal;

  const handleLoadMore = () => {
    if(hasMore && !histLoading){
      fetchHistory(histPage + 1, histPageSize, true);
    }
  };

  const handleChangePageSize = (size:number) => {
    fetchHistory(1, size, false);
  };

  const applyFilters = () => {
    // restart list with filters
    setHistory([]);
    setHistPage(1);
    fetchHistory(1, histPageSize, false);
  };

  const clearFilters = () => {
    setActionFilter('');
    setFromDate('');
    setToDate('');
    setHistory([]);
    setHistPage(1);
    fetchHistory(1, histPageSize, false);
  };

  // auto re-fetch when filters change (debounced slight delay)
  useEffect(()=>{
    if(!open) return;
    if(resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(()=>{
      setHistory([]);
      fetchHistory(1, histPageSize, false);
    }, 400);
    return ()=> { if(resetTimer.current) window.clearTimeout(resetTimer.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionFilter, fromDate, toDate]);

  const openTicket = (codeOrId:string) => {
    // navigate via window location (simplest) adding query param ticketCode
    const url = new URL(window.location.href);
    url.pathname = '/tickets';
    url.searchParams.set('search', codeOrId);
    window.location.href = url.toString();
  };

  const formatDate = (d:string) => new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Detalhes do Usuário</DialogTitle>
          <DialogDescription>Informações somente leitura.</DialogDescription>
        </DialogHeader>
        {loading && <div className='text-sm text-muted-foreground py-4'>Carregando...</div>}
        {!loading && data && (
          <div className='space-y-6 py-2 text-sm'>
            <div>
              <div className='text-xs uppercase text-muted-foreground mb-1'>Nome</div>
              <div className='font-medium'>{data.name}</div>
            </div>
            <div>
              <div className='text-xs uppercase text-muted-foreground mb-1'>Email</div>
              <div className='flex items-center gap-2'><Mail className='h-3 w-3'/>{data.email}</div>
            </div>
            <div className='flex items-center gap-2'>
              {data.isAdmin && <Badge variant='outline'>Admin</Badge>}
              {data.status && data.status.toLowerCase() !== 'active' && (
                <Badge variant='outline' className='bg-muted text-muted-foreground'>{data.status}</Badge>
              )}
            </div>
            <div>
              <div className='text-xs uppercase text-muted-foreground mb-1'>Criado em</div>
              <div className='flex items-center gap-1'><Calendar className='h-3 w-3' /> {formatDate(data.createdAt)}</div>
            </div>
            <div>
              <div className='flex items-center justify-between mb-2 gap-2'>
                <div className='text-xs uppercase text-muted-foreground flex items-center gap-1'>
                  <Clock className='h-3 w-3'/> Histórico de Ações
                </div>
              </div>
              <div className='grid grid-cols-2 gap-2 mb-3'>
                <div className='col-span-2 flex items-center gap-2'>
                  <Filter className='h-3 w-3 text-muted-foreground'/>
                  <select value={actionFilter} onChange={e=> setActionFilter(e.target.value)} className='h-7 text-xs border rounded px-1 bg-background'>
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
                <div className='flex flex-col gap-1'>
                  <label className='text-[10px] text-muted-foreground'>De</label>
                  <input type='date' value={fromDate} onChange={e=> setFromDate(e.target.value)} className='h-7 text-xs border rounded px-1 bg-background'/>
                </div>
                <div className='flex flex-col gap-1'>
                  <label className='text-[10px] text-muted-foreground'>Até</label>
                  <input type='date' value={toDate} onChange={e=> setToDate(e.target.value)} className='h-7 text-xs border rounded px-1 bg-background'/>
                </div>
                <div className='col-span-2 flex gap-2'>
                  <Button type='button' size='xs' variant='secondary' onClick={applyFilters} className='h-7 px-2'>Aplicar</Button>
                  <Button type='button' size='xs' variant='ghost' onClick={clearFilters} className='h-7 px-2'>Limpar</Button>
                </div>
              </div>
              {history.length === 0 && !histLoading && (
                <div className='text-xs text-muted-foreground'>Nenhuma ação recente.</div>
              )}
              {history.length > 0 && (
                <HistoryScroller
                  items={history}
                  loading={histLoading}
                  hasMore={hasMore}
                  onLoadMore={handleLoadMore}
                  openTicket={openTicket}
                />
              )}
              {histLoading && <div className='flex items-center gap-2 text-[11px] text-muted-foreground mt-2'><Loader2 className='h-3 w-3 animate-spin'/>Carregando...</div>}
              <div className='flex items-center justify-between mt-3 gap-2'>
                <div className='flex items-center gap-1'>
                  <span className='text-[10px] text-muted-foreground'>Carregados {history.length} de {histTotal}{hasMore && ' (rolar para carregar mais...)'}</span>
                </div>
                <div className='flex items-center gap-2'>
                  <select className='h-7 text-xs border rounded px-1 bg-background' value={histPageSize} onChange={e=> handleChangePageSize(parseInt(e.target.value,10))}>
                    {[10,20,50].map(s=> <option key={s} value={s}>{s}/lote</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Separate scroller component to isolate intersection observer logic
function HistoryScroller({ items, loading, hasMore, onLoadMore, openTicket }: { items:any[]; loading:boolean; hasMore:boolean; onLoadMore:()=>void; openTicket:(id:string)=>void; }){
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);

  useEffect(()=>{
    if(!hasMore) return; // no need if no more pages
    const sentinel = sentinelRef.current;
    if(!sentinel) return;
    const observer = new IntersectionObserver(entries => {
      for(const e of entries){
        if(e.isIntersecting && !loading){
          onLoadMore();
        }
      }
    }, { root: listRef.current, rootMargin: '100px', threshold: 0.1 });
    observer.observe(sentinel);
    return ()=> { observer.disconnect(); };
  }, [hasMore, loading, onLoadMore]);

  return (
    <ol ref={listRef} className='space-y-3 max-h-72 overflow-auto pr-1 relative'>
      {items.map((h:any)=> (
        <li key={h.ticketId+ h.createdAt} className='flex items-start gap-3 group'>
          <div className='relative mt-0.5'>
            <span className='w-2 h-2 rounded-full bg-primary block' />
          </div>
          <div className='flex-1 min-w-0'>
            <div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
              <div className='flex items-center gap-1'>
                <button type='button' onClick={()=> openTicket(h.ticketCode || h.ticketId)} className='inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded border bg-muted/40 hover:bg-primary/10 hover:text-primary transition-colors'>
                  <Hash className='h-3 w-3'/>{h.ticketCode || h.ticketId?.slice(0,8)}
                </button>
                <button
                  type='button'
                  onClick={()=> {
                    const val = h.ticketCode || h.ticketId;
                    navigator.clipboard.writeText(val).catch(()=>{});
                  }}
                  title='Copiar código'
                  className='opacity-0 group-hover:opacity-100 transition-opacity text-[10px] px-1 py-0.5 rounded bg-muted hover:bg-primary/10'
                >copiar</button>
              </div>
              <span>{new Date(h.createdAt).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit', hour:'2-digit', minute:'2-digit'})}</span>
              <span className='uppercase tracking-wide text-[10px] font-semibold'>{h.actionLabel || h.action}</span>
              {/* ticket meta badges placeholder (will enhance next step) */}
              {h.ticketStatus && <span className='text-[10px] rounded px-1.5 py-0.5 bg-muted'>{h.ticketStatus}</span>}
              {h.ticketPriority && <span className='text-[10px] rounded px-1.5 py-0.5 bg-muted/70'>{h.ticketPriority}</span>}
            </div>
            {h.ticketTitle && <div className='text-[11px] text-muted-foreground mt-0.5 line-clamp-1'>{h.ticketTitle}</div>}
            <div className='text-sm leading-snug mt-1 break-words'>{h.description}</div>
          </div>
        </li>
      ))}
      {hasMore && (
        <div ref={sentinelRef} className='h-6 flex items-center justify-center text-[10px] text-muted-foreground'>
          {loading ? <Loader2 className='h-3 w-3 animate-spin'/> : 'Carregue mais...'}
        </div>
      )}
    </ol>
  );
}
