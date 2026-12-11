import { useEffect, useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { fetchAssignableAccounts, AccountListItem } from '@/lib/accounts-api';
import { Loader2, UserX, Check, ChevronsUpDown, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';

interface AssignUserDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ticketId: string | null;
  currentAssignee?: string | null;
  onAssigned?: (name: string | null) => void;
}

export function AssignUserDialog({ open, onOpenChange, ticketId, currentAssignee, onAssigned }: AssignUserDialogProps){
  const { accessToken } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<AccountListItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selected, setSelected] = useState<AccountListItem | null>(null);
  const debounceRef = useRef<number | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => setDebounced(search.trim()), 350);
    return () => { if (debounceRef.current) window.clearTimeout(debounceRef.current); };
  }, [search]);

  useEffect(() => {
    if (!open) return;
    setPage(1);
  }, [debounced, open]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!open || !accessToken) return;
      setLoading(true);
      try {
        const result = await fetchAssignableAccounts({ token: accessToken, search: debounced, page, pageSize: 10, status: 'active', role: 'all' });
        if (!active) return;
        setUsers(p => page === 1 ? result.items : [...p, ...result.items]);
        const totalLoaded = (page === 1 ? 0 : users.length) + result.items.length;
        setHasMore(totalLoaded < result.total);
      } catch (err: any) {
        if (active) toast({ title: 'Erro', description: err.message || 'Falha ao carregar usuários', variant: 'destructive' });
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [open, accessToken, debounced, page]);

  async function submit(){
    if (!ticketId || !accessToken) return;
    setAssigning(true);
    try {
      const baseRaw = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const base = baseRaw.replace(/\/$/, '');
      const url = /\/api$/i.test(base) ? `${base}/Tickets/${ticketId}/assign` : `${base}/api/Tickets/${ticketId}/assign`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ assignedToAccountId: selected ? selected.id : null })
      });
      if (!res.ok) throw new Error('Falha ao atribuir');
      const json = await res.json();
      onAssigned?.(selected ? (json.assignedToName || selected.name || '—') : null);
      toast({ title: 'Sucesso', description: selected ? 'Responsável atribuído' : 'Atribuição removida' });
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message || 'Falha ao atribuir usuário', variant: 'destructive' });
    } finally { setAssigning(false); }
  }

  function resetState(){
    setSearch('');
    setDebounced('');
    setPage(1);
    setUsers([]);
    setSelected(null);
  }

  useEffect(() => { if (!open) resetState(); }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="space-y-1">
          <DialogTitle>Atribuir Ticket</DialogTitle>
          <DialogDescription>
            {ticketId ? `Atribuir o ticket ${ticketId} para um usuário` : 'Selecionar responsável'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Responsável Atual</p>
            <p className="text-sm">{currentAssignee || 'Não atribuído'}</p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Novo Responsável</p>
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className={cn('w-full justify-between', !selected && 'text-muted-foreground')} disabled={assigning}>
                  {selected ? (selected.name || selected.email) : 'Selecionar usuário'}
                  <ChevronsUpDown className="h-4 w-4 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="p-0 w-[var(--radix-popover-trigger-width)]" align="start">
                <Command shouldFilter={false}>
                  <CommandInput placeholder="Buscar..." value={search} onValueChange={v => setSearch(v)} />
                  <CommandList>
                    <CommandEmpty>{loading ? 'Carregando...' : 'Nenhum usuário'}</CommandEmpty>
                    <CommandGroup>
                      <CommandItem value="__remove" onSelect={() => { setSelected(null); setPopoverOpen(false); }} className="flex items-center gap-2 text-red-600 dark:text-red-500">
                        <X className="h-4 w-4" /> Remover atribuição
                      </CommandItem>
                      {users.map(u => (
                        <CommandItem key={u.id} value={String(u.id)} onSelect={() => { setSelected(u); setPopoverOpen(false); }} className="flex items-center justify-between">
                          <span>{u.name || u.email}</span>
                          {selected && selected.id === u.id && <Check className="h-4 w-4 text-primary" />}
                        </CommandItem>
                      ))}
                      {hasMore && !loading && (
                        <CommandItem value="__more" onSelect={() => setPage(p => p + 1)} className="text-xs justify-center">Carregar mais...</CommandItem>
                      )}
                      {loading && (
                        <div className="px-3 py-2 text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="h-3 w-3 animate-spin"/>Atualizando...</div>
                      )}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <DialogFooter className="flex gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={assigning}>Cancelar</Button>
          <Button type="button" onClick={submit} disabled={assigning} className="gap-2 min-w-36">
            {assigning && <Loader2 className="h-4 w-4 animate-spin" />}
            Atribuir Ticket
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
