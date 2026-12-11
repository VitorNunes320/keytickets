import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { ChevronsUpDown, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useAuthFetch } from '@/lib/auth-fetch';

export type UITicketPriority = 'low' | 'medium' | 'high' | 'urgent';

interface EditTicketDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ticketId: string | null;
  initial: { title: string; description: string; priority: UITicketPriority; categoryId?: string | null; } | null;
  onUpdated: (changes: Partial<{ title: string; description: string; priority: UITicketPriority; lastUpdate: string; category?: string | null; }>) => void;
}

const uiToBackendPriority: Record<UITicketPriority,string> = { low:'Low', medium:'Medium', high:'High', urgent:'Urgent' };
const backendToUiPriority: Record<string, UITicketPriority> = { Low:'low', Medium:'medium', High:'high', Urgent:'urgent' };

export function EditTicketDialog({ open, onOpenChange, ticketId, initial, onUpdated }: EditTicketDialogProps){
  const { toast } = useToast();
  const authFetch = useAuthFetch();
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [priority, setPriority] = useState<UITicketPriority>(initial?.priority || 'medium');
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<{ id: string; name: string; active: boolean }[]>([]);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(initial?.categoryId || null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  // Reset when opens
  useEffect(()=>{
    if(open){
      setTitle(initial?.title || '');
      setDescription(initial?.description || '');
      setPriority(initial?.priority || 'medium');
      setCategoryId(initial?.categoryId || null);
      setCategoryName(null); // will try to resolve when fetching categories
      setDirty(false);
    }
  }, [open, initial?.title, initial?.description, initial?.priority, initial?.categoryId]);

  useEffect(()=>{
    if(!open) return;
    const d = title !== initial?.title || description !== initial?.description || priority !== initial?.priority || categoryId !== (initial?.categoryId || null);
    setDirty(d);
  }, [title, description, priority, categoryId, initial, open]);

  // Lazy fetch of ticket (for full data if list provided placeholder description / category)
  useEffect(()=>{
    (async () => {
      if(open && ticketId && (initial?.description?.startsWith('Descrição indisponível') || initial?.categoryId === undefined)){
        try {
          const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
          const base = rawBase.replace(/\/$/, '');
          const url = /\/api$/i.test(base) ? `${base}/Tickets/${ticketId}` : `${base}/api/Tickets/${ticketId}`;
          const res = await authFetch(url, { method: 'GET' });
          if(res.ok){
            const json = await res.json();
            if(json.description) setDescription(json.description);
            if(json.categoryId) setCategoryId(json.categoryId);
          }
        } catch{ /* ignore */ }
      }
    })();
  }, [open, ticketId, initial, authFetch]);

  // Fetch categories on open
  useEffect(()=>{
    let active = true;
    (async ()=>{
      if(!open) return;
      try {
        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
        const base = rawBase.replace(/\/$/, '');
        const url = /\/api$/i.test(base) ? `${base}/TicketCategories` : `${base}/api/TicketCategories`;
        const res = await authFetch(url, { method: 'GET' });
        if(res.ok){
          const json = await res.json();
          const items = Array.isArray(json) ? json : (json.items || json.data || []);
          const mapped = items.map((c:any)=> ({ id: c.id, name: c.name, active: c.active !== false }));
          if(active){
            setCategories(mapped);
            if(categoryId && !categoryName){
              const found = mapped.find(m=>m.id === categoryId);
              if(found) setCategoryName(found.name);
            }
          }
        }
      } catch{ /* silent */ }
    })();
    return () => { active = false; };
  }, [open, categoryId, categoryName, authFetch]);

  const handleSave = useCallback(async () => {
    if(!ticketId) return;
    if(!dirty){ onOpenChange(false); return; }
    setSaving(true);
    try {
  const payload: any = {};
      if(title !== initial?.title) payload.title = title;
      if(description !== initial?.description) payload.description = description;
      if(priority !== initial?.priority) payload.priority = uiToBackendPriority[priority];
      if(categoryId !== (initial?.categoryId || null)) payload.categoryId = categoryId;
      if(Object.keys(payload).length === 0){ onOpenChange(false); return; }
  const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
  const base = rawBase.replace(/\/$/, '');
  const url = /\/api$/i.test(base) ? `${base}/Tickets/${ticketId}` : `${base}/api/Tickets/${ticketId}`;
  const res = await authFetch(url, { method:'PATCH', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(payload) });
      if(!res.ok) throw new Error('Falha ao atualizar ticket');
      const json = await res.json();
      onUpdated({
        title: json.title,
        description: json.description,
        priority: backendToUiPriority[json.priority] || priority,
        lastUpdate: json.updatedAt || new Date().toISOString(),
        category: json.categoryName || null
      });
      toast({ title:'Ticket atualizado', description:'Alterações salvas com sucesso.' });
      onOpenChange(false);
    } catch(err:any){
      toast({ title:'Erro', description: err.message || 'Falha ao salvar alterações', variant:'destructive' });
    } finally { setSaving(false); }
  }, [ticketId, title, description, priority, initial, onUpdated, toast, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={v=>{ if(!saving) onOpenChange(v); }}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Editar Ticket</DialogTitle>
          {ticketId && (
            <p className='text-xs text-muted-foreground'>Código: <span className='font-mono'>{ticketId}</span></p>
          )}
          <DialogDescription>Atualize as informações básicas do ticket.</DialogDescription>
        </DialogHeader>
        <div className='space-y-4 py-2'>
          <div className='space-y-2'>
            <Label htmlFor='et-title'>Título</Label>
            <Input id='et-title' value={title} maxLength={120} onChange={e=>setTitle(e.target.value)} placeholder='Título do ticket' />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='et-desc'>Descrição</Label>
            <Textarea id='et-desc' value={description} onChange={e=>setDescription(e.target.value)} rows={6} maxLength={5000} placeholder='Detalhes do ticket...' />
            <p className='text-[10px] text-muted-foreground text-right'>{description.length}/5000</p>
          </div>
          <div className='space-y-2'>
            <Label>Prioridade</Label>
            <div className='flex gap-2 flex-wrap'>
              {(['low','medium','high','urgent'] as UITicketPriority[]).map(p => (
                <button
                  key={p}
                  type='button'
                  onClick={()=>setPriority(p)}
                  className={`px-3 py-1 rounded-md border text-xs font-medium transition-colors ${priority===p?'bg-primary text-primary-foreground border-primary':'hover:bg-accent'}`}
                >{p==='low'?'Baixa':p==='medium'?'Média':p==='high'?'Alta':'Urgente'}</button>
              ))}
            </div>
          </div>
          <div className='space-y-2'>
            <Label>Categoria</Label>
            <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
              <PopoverTrigger asChild>
                <Button variant='outline' role='combobox' className={cn('w-full justify-between', !categoryId && 'text-muted-foreground')} type='button'>
                  {categoryId ? (categoryName || categories.find(c=>c.id===categoryId)?.name || 'Selecionada') : 'Selecionar categoria'}
                  <ChevronsUpDown className='h-4 w-4 opacity-50'/>
                </Button>
              </PopoverTrigger>
              <PopoverContent className='p-0 w-[var(--radix-popover-trigger-width)]' align='start'>
                <Command shouldFilter={false}>
                  <CommandInput placeholder='Buscar...' value={categorySearch} onValueChange={setCategorySearch} />
                  <CommandList>
                    <CommandEmpty>Nenhuma categoria</CommandEmpty>
                    <CommandGroup>
                      <CommandItem value='__clear' onSelect={()=>{ setCategoryId(null); setCategoryName(null); setCategoryOpen(false); }} className='text-red-500 dark:text-red-400'>
                        <X className='h-4 w-4 mr-2'/> Remover categoria
                      </CommandItem>
                      {categories
                        .filter(c=> !categorySearch || c.name.toLowerCase().includes(categorySearch.toLowerCase()))
                        .map(c => (
                        <CommandItem key={c.id} value={c.id} onSelect={()=>{ setCategoryId(c.id); setCategoryName(c.name); setCategoryOpen(false); }} className='flex items-center justify-between'>
                          <span className='truncate'>{c.name}</span>
                          {categoryId === c.id && <Check className='h-4 w-4 text-primary'/>}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button type='button' variant='outline' disabled={saving} onClick={()=>onOpenChange(false)}>Cancelar</Button>
          <Button type='button' disabled={saving || !dirty || title.trim().length===0} onClick={handleSave} className='min-w-28'>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
