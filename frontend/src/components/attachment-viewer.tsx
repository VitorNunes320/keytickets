import { safeAttachmentUrl } from '@/lib/api-security';
import { useEffect, useState, useCallback, useRef } from 'react';
import { Loader2, RefreshCw, Download, Copy, Trash2, FileText, File as FileIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export interface TicketAttachment { id: string; fileName: string; size: number; contentType?: string | null; url?: string; createdAt?: string; }

interface AttachmentViewerProps {
  ticketId: string;
  token: string;
  apiBase: string;
}

export function AttachmentViewer({ ticketId, token, apiBase }: AttachmentViewerProps) {
  const { toast } = useToast();
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<TicketAttachment | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const currentIndex = preview ? attachments.findIndex(a => a.id === preview.id) : -1;
  const showPrev = currentIndex > 0;
  const showNext = currentIndex >= 0 && currentIndex < attachments.length - 1;
  const [textCache, setTextCache] = useState<Record<string,string>>({});
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const endpoint = `Tickets/${encodeURIComponent(ticketId)}/attachments`;
      const url = /\/api$/i.test(apiBase) ? `${apiBase}/${endpoint}` : `${apiBase}/api/${endpoint}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Falha ao carregar anexos');
      const json = await res.json();
      const list = Array.isArray(json) ? json : (json?.data ?? []);
      setAttachments(Array.isArray(list) ? list.map(att => ({ ...att, url: safeAttachmentUrl(att.url) })) : []);
    } catch(e:any){ setError(e.message || 'Erro desconhecido'); }
    finally { setLoading(false); }
  }, [ticketId, token, apiBase]);

  useEffect(() => { load(); }, [load]);

  // load text content lazily
  useEffect(() => {
    (async () => {
      if (!preview) return; const ext = preview.fileName.split('.').pop()?.toLowerCase();
      if (ext !== 'txt') { setTextError(null); return; }
      if (textCache[preview.id] || !preview.url) return;
      try { setTextLoading(true); setTextError(null); const r = await fetch(preview.url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if(!r.ok) throw new Error(`HTTP ${r.status}`); if (Number(r.headers.get('content-length')) > 10 * 1024 * 1024) throw new Error('Arquivo muito grande'); const t = (await r.text()).slice(0, 200_000); setTextCache(c=>({...c,[preview.id]:t})); }
      catch(e:any){ setTextError(e.message||'Erro ao carregar texto'); }
      finally { setTextLoading(false); }
    })();
  }, [preview, textCache]);

  const openAt = (i:number) => { if (i>=0 && i<attachments.length) setPreview(attachments[i]); };
  useEffect(() => {
    if (!preview) return; const h = (e:KeyboardEvent)=>{ if(e.key==='ArrowLeft'&&showPrev) openAt(currentIndex-1); else if(e.key==='ArrowRight'&&showNext) openAt(currentIndex+1); }; window.addEventListener('keydown', h); return ()=> window.removeEventListener('keydown', h); } , [preview, currentIndex, showPrev, showNext, attachments]);

  const apiRoot = apiBase.replace(/\/$/, '');

  return (
    <div className='space-y-3'>
      <div className='flex items-center gap-2'>
        <span className='inline-flex items-center gap-1 text-sm font-semibold'><span className='text-muted-foreground'>Anexos</span></span>
        <Button variant='outline' size='sm' className='h-6 px-2 gap-1' disabled={loading} onClick={load}>
          {loading ? <Loader2 className='h-3.5 w-3.5 animate-spin'/> : <RefreshCw className='h-3.5 w-3.5'/>}
          Atualizar
        </Button>
      </div>
      {error && (
        <Alert variant='destructive'><AlertDescription className='flex items-center gap-2 text-xs'>{error}</AlertDescription></Alert>
      )}
      <div className='rounded-md border bg-card p-4'>
        {loading && <div className='text-sm text-muted-foreground flex items-center gap-2'><Loader2 className='h-4 w-4 animate-spin'/>Carregando anexos...</div>}
        {!loading && attachments.length===0 && !error && <div className='text-sm text-muted-foreground'>Nenhum anexo.</div>}
        {!loading && attachments.length>0 && (
          <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {attachments.map((att,i)=>{
              const ext = att.fileName.split('.').pop()?.toLowerCase();
              const isImg = ext && ['png','jpg','jpeg','gif','webp'].includes(ext);
              const isPdf = ext === 'pdf';
              const sizeKB = (att.size/1024).toFixed(1);
              return (
                <div key={att.id} className='group relative flex gap-3 p-3 border rounded-md bg-background/60 hover:bg-accent/30 transition-colors text-xs'>
                  <div className='w-14 h-14 flex items-center justify-center rounded border bg-muted overflow-hidden'>
                    {isImg && att.url && <AutoRefreshImage src={att.url} alt={att.fileName} onExpired={load} className='object-cover w-full h-full' />}
                    {!isImg && isPdf && <FileText className='h-6 w-6 text-muted-foreground' />}
                    {!isImg && !isPdf && <FileIcon className='h-6 w-6 text-muted-foreground' />}
                  </div>
                  <div className='flex-1 min-w-0 space-y-1'>
                    <div className='font-medium truncate' title={att.fileName}>{att.fileName}</div>
                    <div className='text-muted-foreground truncate'>{sizeKB} KB</div>
                    <div className='flex flex-wrap gap-2 pt-1'>
                      {att.url && (
                        <button type='button' onClick={()=> setPreview(att)} className='inline-flex items-center gap-1 border rounded px-2 py-0.5 hover:bg-accent transition-colors'>
                          <Download className='h-3.5 w-3.5'/>Abrir
                        </button>
                      )}
                      {att.url && (
                        <button type='button' onClick={() => { navigator.clipboard.writeText(att.url!); toast({ title:'Link copiado' }); }} className='inline-flex items-center gap-1 border rounded px-2 py-0.5 hover:bg-accent transition-colors'>
                          <Copy className='h-3.5 w-3.5'/>Copiar
                        </button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button type='button' className='inline-flex items-center gap-1 border rounded px-2 py-0.5 hover:bg-destructive/10 text-destructive transition-colors'>
                            <Trash2 className='h-3.5 w-3.5'/>Excluir
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remover anexo?</AlertDialogTitle>
                            <AlertDialogDescription className='text-xs'>Esta ação não pode ser desfeita.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction disabled={deleteLoading && deletingId===att.id} onClick={async () => {
                              setDeletingId(att.id); setDeleteLoading(true);
                              try {
                                const endpoint = `Tickets/${encodeURIComponent(ticketId)}/attachments/${att.id}`;
                                const url = /\/api$/i.test(apiRoot) ? `${apiRoot}/${endpoint}` : `${apiRoot}/api/${endpoint}`;
                                const res = await fetch(url, { method:'DELETE', headers:{ Authorization:`Bearer ${token}` }});
                                if (res.status === 204) {
                                  setAttachments(prev => prev.filter(a => a.id !== att.id));
                                  if (preview?.id === att.id) setPreview(null);
                                  toast({ title:'Anexo removido' });
                                } else {
                                  toast({ title:'Falha ao excluir', description:`HTTP ${res.status}`, variant:'destructive' });
                                }
                              } catch(e:any){ toast({ title:'Erro de rede', description:e.message, variant:'destructive' }); }
                              finally { setDeleteLoading(false); setDeletingId(null); }
                            }}>{deleteLoading && deletingId===att.id? 'Excluindo...' : 'Excluir'}</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className='mt-3 text-[11px] text-muted-foreground'>Links são temporários (URLs assinadas). Use "Atualizar" se expirar.</p>
      </div>
      <PreviewDialog attachments={attachments} preview={preview} setPreview={setPreview} load={load} textCache={textCache} textError={textError} textLoading={textLoading} />
    </div>
  );
}

function PreviewDialog({ attachments, preview, setPreview, load, textCache, textError, textLoading }: any) {
  const currentIndex = preview ? attachments.findIndex((a:TicketAttachment)=> a.id===preview.id) : -1;
  const showPrev = currentIndex > 0; const showNext = currentIndex >=0 && currentIndex < attachments.length - 1;
  const openAt = (i:number) => { if (i>=0 && i<attachments.length) setPreview(attachments[i]); };
  useEffect(()=>{
    if(!preview) return; const h = (e:KeyboardEvent)=>{ if(e.key==='ArrowLeft'&&showPrev) openAt(currentIndex-1); else if(e.key==='ArrowRight'&&showNext) openAt(currentIndex+1); }; window.addEventListener('keydown', h); return ()=> window.removeEventListener('keydown', h); }, [preview, currentIndex, showPrev, showNext, attachments]);
  return (
    <Dialog open={!!preview} onOpenChange={(o)=> { if(!o) setPreview(null); }}>
      <DialogContent className='max-w-4xl'>
        <DialogHeader>
          <DialogTitle className='flex items-center justify-between gap-4'>
            <div className='flex items-center gap-3 min-w-0'>
              <span className='text-sm font-medium truncate max-w-[420px]' title={preview?.fileName}>{preview?.fileName}</span>
              {preview && <span className='text-[10px] px-1.5 py-0.5 rounded bg-muted border font-mono'>{currentIndex+1}/{attachments.length}</span>}
            </div>
            <div className='flex items-center gap-2'>
              {showPrev && <button type='button' onClick={()=> openAt(currentIndex-1)} className='h-7 px-2 rounded-md border text-xs hover:bg-accent'>Anterior</button>}
              {showNext && <button type='button' onClick={()=> openAt(currentIndex+1)} className='h-7 px-2 rounded-md border text-xs hover:bg-accent'>Próximo</button>}
              {preview?.url && <a href={preview.url} target='_blank' rel='noopener noreferrer' className='text-xs underline opacity-70 hover:opacity-100'>Nova aba</a>}
            </div>
          </DialogTitle>
        </DialogHeader>
        <div className='mt-2'>
          {preview && preview.url && (()=>{
            const ext = preview.fileName.split('.').pop()?.toLowerCase();
            const isImg = ext && ['png','jpg','jpeg','gif','webp'].includes(ext);
            const isPdf = ext === 'pdf';
            const isTxt = ext === 'txt';
            if (isImg) return <ZoomableImage src={preview.url} alt={preview.fileName} onImageError={load} />;
            if (isPdf) return <iframe sandbox="" referrerPolicy="no-referrer" src={preview.url} className='w-full h-[70vh] rounded border' title={preview.fileName} />;
            if (isTxt) return (
              <div className='w-full max-h-[70vh] overflow-auto rounded border bg-muted/30 p-3 text-xs font-mono whitespace-pre-wrap'>
                {textLoading && <div className='text-muted-foreground'>Carregando...</div>}
                {textError && <div className='text-destructive'>Erro: {textError}</div>}
                {!textLoading && !textError && (textCache[preview.id] || '(vazio)')}
              </div>
            );
            return <div className='text-sm text-muted-foreground space-y-3'><p>Pré-visualização não disponível.</p>{preview.url && <a href={preview.url} target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-2 border rounded px-3 py-1.5 text-xs hover:bg-accent'><Download className='h-4 w-4'/> Abrir / Download</a>}</div>;
          })()}
          {preview && attachments.length > 1 && (
            <div className='mt-4 border-t pt-3'>
              <div className='flex gap-2 overflow-x-auto pb-1'>
                {attachments.map((a:TicketAttachment,i:number)=>{
                  const ext = a.fileName.split('.').pop()?.toLowerCase();
                  const isImg = ext && ['png','jpg','jpeg','gif','webp'].includes(ext);
                  const active = a.id === preview.id;
                  return (
                    <button key={a.id} onClick={()=>openAt(i)} className={cn('relative flex-shrink-0 w-16 h-16 border rounded-md overflow-hidden bg-muted', active ? 'ring-2 ring-primary border-primary':'opacity-70 hover:opacity-100')} title={a.fileName} type='button'>
                      {isImg && a.url && <img src={a.url} className='object-cover w-full h-full' />}
                      {!isImg && <span className='text-[10px] p-1 break-words text-center w-full h-full flex items-center justify-center text-muted-foreground'>{ext || 'file'}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ZoomableImage({ src, alt, onImageError }: { src: string; alt: string; onImageError?: () => void }) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const onWheel = (e: React.WheelEvent) => { e.preventDefault(); const delta = -e.deltaY * 0.0015; setScale(s => { let n = s + delta; if (n<0.5) n=0.5; if(n>5) n=5; return parseFloat(n.toFixed(3)); }); };
  const onPointerDown = (e: React.PointerEvent) => { if(scale<=1) return; setDragging(true); (e.target as HTMLElement).setPointerCapture(e.pointerId); last.current = { x:e.clientX, y:e.clientY }; };
  const onPointerMove = (e: React.PointerEvent) => { if(!dragging||!last.current) return; const dx=e.clientX-last.current.x; const dy=e.clientY-last.current.y; last.current={x:e.clientX,y:e.clientY}; setPos(p=>({x:p.x+dx,y:p.y+dy})); };
  const onPointerUp = (e: React.PointerEvent) => { setDragging(false); (e.target as HTMLElement).releasePointerCapture(e.pointerId); };
  useEffect(()=>{ if(scale===1) setPos({x:0,y:0}); },[scale]);
  return (
    <div className='relative select-none'>
      <div className='absolute right-2 top-2 z-10 flex gap-1'>
        <button type='button' onClick={()=> setScale(s=> Math.min(5, parseFloat((s+0.25).toFixed(2))))} className='h-7 w-7 rounded bg-background/80 border text-xs font-medium hover:bg-accent'>+</button>
        <button type='button' onClick={()=> setScale(s=> Math.max(0.5, parseFloat((s-0.25).toFixed(2))))} className='h-7 w-7 rounded bg-background/80 border text-xs font-medium hover:bg-accent'>−</button>
        <button type='button' onClick={()=> { setScale(1); setPos({x:0,y:0}); }} className='h-7 px-2 rounded bg-background/80 border text-[10px] font-medium hover:bg-accent'>Reset</button>
      </div>
      <div onWheel={onWheel} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerLeave={onPointerUp} className='max-h-[70vh] flex items-center justify-center overflow-hidden rounded border bg-black/5 cursor-[grab]' style={{ touchAction:'none' }}>
        <img src={src} alt={alt} draggable={false} onError={()=> { if(onImageError) onImageError(); }} className='select-none' style={{ transform:`translate(${pos.x}px, ${pos.y}px) scale(${scale})`, transition: dragging? 'none':'transform 0.12s ease' }} />
      </div>
      <div className='mt-2 text-center text-[11px] text-muted-foreground'>Scroll para zoom • Arraste para mover • {Math.round(scale*100)}%</div>
    </div>
  );
}

function AutoRefreshImage({ src, alt, onExpired, className }: { src: string; alt: string; onExpired: () => void; className?: string }) {
  const [attempted, setAttempted] = useState(false);
  return <img src={src} alt={alt} className={className} onError={() => { if(!attempted){ setAttempted(true); onExpired(); } }} />;
}
