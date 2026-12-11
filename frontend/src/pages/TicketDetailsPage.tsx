import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Clock, User, History, Tag, AlertCircle, Plus, UserPlus, Pencil, Trash2, ArrowRight, Flag } from 'lucide-react';
import { AttachmentViewer } from '@/components/attachment-viewer';
import { StatusBadge } from '@/components/status-badge';
import { PriorityBadge } from '@/components/priority-badge';
import { useAuth } from '@/context/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { AssignUserDialog } from '@/components/assign-user-dialog';
import { EditTicketDialog } from '@/components/edit-ticket-dialog';
import { DeleteTicketConfirm } from '@/components/delete-ticket-confirm';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';

interface TicketDetail {
  id: string;
  code?: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  categoryName?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  createdByName?: string | null;
  assignedToName?: string | null;
}

interface TicketAttachment { id: string; fileName: string; size: number; contentType?: string | null; url?: string; createdAt?: string; }

interface HistoryItemDto { id: string; ticketId: string; action: string; description: string; createdByName?: string; createdAt: string; }

function mapStatusToUI(s: string): 'open' | 'progress' | 'resolved' | 'closed' {
  switch (s) {
    case 'InProgress': return 'progress';
    case 'Resolved': return 'resolved';
    case 'Closed': return 'closed';
    default: return 'open';
  }
}
function mapPriorityToUI(p: string): 'low' | 'medium' | 'high' | 'urgent' {
  switch (p) {
    case 'Low': return 'low';
    case 'High': return 'high';
    case 'Urgent': return 'urgent';
    default: return 'medium';
  }
}

// Lightweight in-file zoomable image component (avoids external deps)
function ZoomableImage({ src, alt, onImageError }: { src: string; alt: string; onImageError?: () => void }) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.0015; // smooth
    setScale(s => {
      let next = s + delta;
      if (next < 0.5) next = 0.5;
      if (next > 5) next = 5;
      return parseFloat(next.toFixed(3));
    });
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (scale <= 1) return; // no pan when not zoomed
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !last.current) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };
    setPos(p => ({ x: p.x + dx, y: p.y + dy }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    setDragging(false);
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };
  const reset = () => { setScale(1); setPos({ x:0, y:0 }); };

  useEffect(() => { if (scale === 1) setPos({x:0,y:0}); }, [scale]);

  return (
    <div className='relative select-none'>
      <div className='absolute right-2 top-2 z-10 flex gap-1'>
        <button type='button' onClick={()=> setScale(s => Math.min(5, parseFloat((s+0.25).toFixed(2))))} className='h-7 w-7 rounded bg-background/80 border text-xs font-medium hover:bg-accent'>+</button>
        <button type='button' onClick={()=> setScale(s => Math.max(0.5, parseFloat((s-0.25).toFixed(2))))} className='h-7 w-7 rounded bg-background/80 border text-xs font-medium hover:bg-accent'>−</button>
        <button type='button' onClick={reset} className='h-7 px-2 rounded bg-background/80 border text-[10px] font-medium hover:bg-accent'>Reset</button>
      </div>
      <div
        ref={containerRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className='max-h-[70vh] flex items-center justify-center overflow-hidden rounded border bg-black/5 cursor-[grab]'
        style={{ touchAction: 'none' }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          onError={() => { if(onImageError) onImageError(); }}
          className='select-none'
          style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`, transition: dragging? 'none':'transform 0.12s ease' }}
        />
      </div>
      <div className='mt-2 text-center text-[11px] text-muted-foreground'>Scroll para zoom • Arraste para mover • {Math.round(scale*100)}%</div>
    </div>
  );
}

// Wrapper for grid thumbnails that retries once when signed URL expired
function AutoRefreshImage({ src, alt, onExpired, className }: { src: string; alt: string; onExpired: () => void; className?: string }) {
  const [attempted, setAttempted] = useState(false);
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        if (!attempted) { setAttempted(true); onExpired(); }
      }}
    />
  );
}

export default function TicketDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItemDto[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignee, setAssignee] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  // attachments now handled by AttachmentViewer component

  // Load ticket details
  useEffect(() => {
    let active = true;
    (async () => {
      if (!id || !accessToken) return;
      setLoading(true); setError(null);
      try {
        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
        const base = rawBase.replace(/\/$/, '');
        const endpoint = `Tickets/${encodeURIComponent(id)}`;
        const url = /\/api$/i.test(base) ? `${base}/${endpoint}` : `${base}/api/${endpoint}`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
        if (res.status === 404) { if (active) setError('Ticket não encontrado'); return; }
        if (!res.ok) throw new Error('Falha ao carregar ticket');
        const json = await res.json();
        if (active) { setTicket(json); setAssignee(json.assignedToName || null); }
      } catch (e: any) {
        if (active) setError(e.message || 'Erro desconhecido');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id, accessToken]);

  // History (always query using resolved ticket UUID so /tickets/TCK-XXXXX routes also load history)
  const resolvedTicketId = ticket?.id;
  const loadHistory = useCallback(async () => {
    if (!resolvedTicketId || !accessToken) return;
    setHistoryLoading(true);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const base = rawBase.replace(/\/$/, '');
      const url = /\/api$/i.test(base) ? `${base}/TicketHistory?ticketId=${resolvedTicketId}&page=1&pageSize=20` : `${base}/api/TicketHistory?ticketId=${resolvedTicketId}&page=1&pageSize=20`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (res.ok) {
        const json = await res.json();
        const payload = (json as any).data ? (json as any).data : json;
        setHistory(payload.items || payload.Items || []);
      }
    } catch {
      // silent
    } finally { setHistoryLoading(false); }
  }, [resolvedTicketId, accessToken]);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  // (preview & text loading moved to AttachmentViewer component)

  const formatDate = (d: string | undefined | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleString('pt-BR');
  };

  function historyMeta(action?: string){
    switch(action){
      case 'Created': return { icon: <Plus className='h-3.5 w-3.5 text-emerald-500' />, badge:'Criado' };
      case 'StatusChanged': return { icon: <ArrowRight className='h-3.5 w-3.5 text-amber-500' />, badge:'Status' };
      case 'PriorityChanged': return { icon: <Flag className='h-3.5 w-3.5 text-pink-500' />, badge:'Prioridade' };
      case 'Assigned': return { icon: <UserPlus className='h-3.5 w-3.5 text-blue-500' />, badge:'Atribuição' };
      case 'CategoryChanged': return { icon: <Tag className='h-3.5 w-3.5 text-violet-500' />, badge:'Categoria' };
      case 'Updated': return { icon: <Pencil className='h-3.5 w-3.5 text-sky-500' />, badge:'Atualizado' };
      case 'Deleted': return { icon: <Trash2 className='h-3.5 w-3.5 text-red-600' />, badge:'Excluído' };
      default: return { icon: <History className='h-3.5 w-3.5 text-muted-foreground' />, badge:'Ação' };
    }
  }

  return (
    <SidebarProvider>
      <div className='min-h-screen flex w-full bg-background'>
        <AppSidebar />
        <main className='flex-1'>
          <div className='flex-1 space-y-6 p-6'>
            <div className='flex items-center gap-4'>
              <SidebarTrigger showOnlyWhenCollapsed={false} />
              <Button variant='outline' size='sm' onClick={() => navigate(-1)} className='gap-2'>
                <ArrowLeft className='h-4 w-4' /> Voltar
              </Button>
            </div>
            {loading && (
              <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' /> Carregando ticket...
              </div>
            )}
            {error && (
              <Alert variant='destructive'>
                <AlertDescription className='flex items-center gap-2'>
                  <AlertCircle className='h-4 w-4' /> {error}
                </AlertDescription>
              </Alert>
            )}
            {!loading && !error && ticket && (
              <div className='space-y-8'>
                <div className='space-y-4'>
                  <div className='flex flex-wrap items-start justify-between gap-4'>
                    <div className='space-y-1'>
                      <h1 className='text-xl font-semibold tracking-tight flex items-center gap-2'>
                        <Clock className='h-5 w-5 text-muted-foreground' />
                        <span className='inline-flex items-center gap-2'>
                          <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-mono border ${
                            ticket.status === 'Open' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                            ticket.status === 'InProgress' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                            ticket.status === 'Resolved' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                            ticket.status === 'Closed' ? 'bg-neutral-100 text-neutral-600 border-neutral-300' : 'bg-muted'
                          }`}>{ticket.code || ticket.id}</span>
                          <span>- {ticket.title}</span>
                        </span>
                        <button
                          onClick={() => { navigator.clipboard.writeText(ticket.code || ticket.id); toast({ title: 'Código copiado', description: (ticket.code || ticket.id) + ' copiado para área de transferência' }); }}
                          className='text-xs px-2 py-1 border rounded hover:bg-accent transition-colors'
                          title='Copiar código'
                          type='button'
                        >Copiar</button>
                      </h1>
                      <p className='text-sm text-muted-foreground'>Visualizar detalhes do ticket</p>
                    </div>
                  </div>
                  <div className='flex flex-wrap items-center gap-2'>
                    <StatusBadge status={mapStatusToUI(ticket.status)} />
                    <PriorityBadge priority={mapPriorityToUI(ticket.priority)} />
                    {ticket.categoryName && (
                      <Badge variant='secondary' className='text-xs font-medium'>{ticket.categoryName}</Badge>
                    )}
                  </div>
                </div>

                {/* Descrição */}
                <div className='space-y-2'>
                  <h3 className='text-sm font-medium text-muted-foreground'>Descrição</h3>
                  <div className='rounded-md border bg-card p-4 text-sm whitespace-pre-wrap leading-relaxed'>
                    {ticket.description || '—'}
                  </div>
                </div>

                {/* Metadados */}
                <div className='grid sm:grid-cols-2 md:grid-cols-4 gap-6 text-sm'>
                  <div className='space-y-1'>
                    <p className='text-xs text-muted-foreground font-medium'>Criado por</p>
                    <p>{ticket.createdByName || '—'}</p>
                  </div>
                  <div className='space-y-1'>
                    <p className='text-[11px] uppercase tracking-wide text-muted-foreground font-medium'>Responsável</p>
                    <div className='flex items-center gap-2'>
                      {assignee ? (
                        <div className='flex items-center gap-2 rounded-full border px-2 py-1 bg-muted/40'>
                          <Avatar className='h-6 w-6'>
                            <AvatarFallback className='text-[10px] font-medium'>
                              {assignee.substring(0,2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className='text-xs font-medium max-w-[120px] truncate'>{assignee}</span>
                        </div>
                      ) : (
                        <span className='text-xs text-muted-foreground italic'>Não atribuído</span>
                      )}
                      <TooltipProvider>
                        <Tooltip delayDuration={200}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => setAssignOpen(true)}
                              className='h-7 w-7 inline-flex items-center justify-center rounded-md border bg-background hover:bg-accent text-muted-foreground transition-colors'
                              aria-label={assignee ? 'Alterar responsável' : 'Atribuir responsável'}
                            >
                              {assignee ? <Pencil className='h-3.5 w-3.5'/> : <UserPlus className='h-3.5 w-3.5'/>}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side='top' className='text-xs'>
                            {assignee ? 'Alterar responsável' : 'Atribuir responsável'}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                  <div className='space-y-1'>
                    <p className='text-xs text-muted-foreground font-medium'>Criado em</p>
                    <p>{formatDate(ticket.createdAt)}</p>
                  </div>
                  <div className='space-y-1'>
                    <p className='text-xs text-muted-foreground font-medium'>Última atualização</p>
                    <p>{formatDate(ticket.updatedAt)}</p>
                  </div>
                </div>

                {/* Anexos (refatorado em componente) */}
                {id && accessToken && (
                  <AttachmentViewer ticketId={ticket.id} token={accessToken} apiBase={(import.meta.env.VITE_API_URL as string || '').replace(/\/$/, '')} />
                )}

                {/* Histórico */}
                <div className='space-y-3'>
                  <div className='flex items-center gap-2'>
                    <History className='h-4 w-4 text-muted-foreground' />
                    <h3 className='text-sm font-semibold'>Histórico de Alterações</h3>
                  </div>
                  <div className='rounded-md border bg-card divide-y overflow-hidden'>
                    {historyLoading && (
                      <div className='p-4 text-sm text-muted-foreground flex items-center gap-2'><Loader2 className='h-4 w-4 animate-spin'/>Carregando histórico...</div>
                    )}
                    {!historyLoading && history.length === 0 && (
                      <div className='p-4 text-sm text-muted-foreground'>Nenhum evento registrado.</div>
                    )}
                    {!historyLoading && history.map(h => {
                      const meta = historyMeta((h as any).action);
                      return (
                        <div key={h.id} className='p-4 text-sm flex flex-col gap-1'>
                          <div className='flex items-center gap-2'>
                            {meta.icon}
                            <span className='font-medium'>[{ticket.code || ticket.id}] {h.description}</span>
                            <span className='ml-auto inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium text-muted-foreground'>{meta.badge}</span>
                          </div>
                          <div className='flex items-center gap-3 text-xs text-muted-foreground'>
                            <User className='h-3 w-3' /> {h.createdByName || '—'}
                            <Clock className='h-3 w-3' /> {formatDate(h.createdAt)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Footer actions */}
                <div className='flex justify-end gap-3 pt-2'>
                  <Button variant='outline' onClick={() => navigate(-1)}>Voltar</Button>
                  <Button variant='secondary' onClick={()=> setEditOpen(true)} className='gap-2'>
                    <Pencil className='h-4 w-4'/> Editar
                  </Button>
                  <Button variant='destructive' onClick={()=> setDeleteOpen(true)} className='gap-2'>
                    <Trash2 className='h-4 w-4'/> Excluir
                  </Button>
                </div>
                <AssignUserDialog
                  open={assignOpen}
                  onOpenChange={setAssignOpen}
                  ticketId={ticket.code || ticket.id}
                  currentAssignee={assignee}
                  onAssigned={(name) => { setAssignee(name); toast({ title: 'Atribuição atualizada' }); loadHistory(); }}
                />
                <EditTicketDialog
                  open={editOpen}
                  onOpenChange={setEditOpen}
                  ticketId={ticket.code || ticket.id}
                  initial={{ title: ticket.title, description: ticket.description, priority: mapPriorityToUI(ticket.priority) }}
                  onUpdated={(changes) => {
                    setTicket(t => t ? { ...t, ...('title' in changes ? { title: changes.title! } : {}), ...('description' in changes ? { description: changes.description! } : {}), ...('priority' in changes ? { priority: (changes.priority === 'low' ? 'Low' : changes.priority === 'high' ? 'High' : changes.priority === 'urgent' ? 'Urgent' : 'Medium') } : {}), updatedAt: changes.lastUpdate || t.updatedAt } : t);
                    if(changes.title || changes.description || changes.priority){
                      toast({ title: 'Ticket atualizado' });
                      loadHistory();
                    }
                  }}
                />
                <DeleteTicketConfirm
                  open={deleteOpen}
                  onOpenChange={setDeleteOpen}
                  ticketId={ticket.id}
                  onDeleted={() => { toast({ title:'Ticket excluído'}); navigate('/tickets'); }}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
