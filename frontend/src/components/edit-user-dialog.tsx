import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuthFetch } from '@/lib/auth-fetch';

interface EditUserDialogProps {
  userId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onUpdated: () => void;
}

export function EditUserDialog({ userId, open, onOpenChange, onUpdated }: EditUserDialogProps){
  const { toast } = useToast();
  const authFetch = useAuthFetch();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('active');
  const [isAdmin, setIsAdmin] = useState(false);
  const [initial, setInitial] = useState<any>(null);

  // Load user details on open
  useEffect(()=>{
    if(!open || !userId) return;
    (async ()=>{
      setLoading(true);
      try {
        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
        const base = rawBase.replace(/\/$/, '') || window.location.origin;
        const url = /\/api$/i.test(base) ? `${base}/Accounts/${userId}` : `${base}/api/Accounts/${userId}`;
        const res = await authFetch(url);
        if(!res.ok) throw new Error('Falha ao carregar usuário');
        const json = await res.json();
        setInitial(json);
        setName(json.name || '');
        setEmail(json.email || '');
        setStatus((json.status || 'Active').toLowerCase());
        setIsAdmin(!!json.isAdmin);
      } catch(err:any){
        toast({ title:'Erro', description: err.message || 'Falha ao carregar', variant:'destructive' });
        onOpenChange(false);
      } finally { setLoading(false); }
    })();
  }, [open, userId, authFetch, toast, onOpenChange]);

  const handleSave = async () => {
    if(!userId || !initial) return;
    const payload: any = {};
    if(name !== initial.name) payload.name = name;
    if(status !== (initial.status || '').toLowerCase()) payload.status = status;
    if(isAdmin !== !!initial.isAdmin) payload.isAdmin = isAdmin;
    if(Object.keys(payload).length === 0){ onOpenChange(false); return; }
    setSaving(true);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const base = rawBase.replace(/\/$/, '') || window.location.origin;
      const url = /\/api$/i.test(base) ? `${base}/Accounts/${userId}` : `${base}/api/Accounts/${userId}`;
      const res = await authFetch(url, { method:'PATCH', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(payload) });
      if(!res.ok) throw new Error('Falha ao salvar');
      toast({ title:'Usuário atualizado', description:'Alterações salvas com sucesso.' });
      onUpdated();
      onOpenChange(false);
    } catch(err:any){
      toast({ title:'Erro', description: err.message || 'Falha ao salvar', variant:'destructive' });
    } finally { setSaving(false); }
  };

  const disabled = loading || saving;

  return (
    <Dialog open={open} onOpenChange={(v)=> { if(!saving) onOpenChange(v); }}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Editar Usuário</DialogTitle>
          <DialogDescription>Atualize informações do usuário.</DialogDescription>
        </DialogHeader>
        {loading ? <div className='text-sm text-muted-foreground py-4'>Carregando...</div> : (
          <div className='space-y-4 py-2'>
            <div className='space-y-2'>
              <Label htmlFor='eu-name'>Nome</Label>
              <Input id='eu-name' value={name} onChange={e=>setName(e.target.value)} maxLength={120} />
            </div>
            <div className='space-y-2'>
              <Label>Email</Label>
              <Input value={email} disabled />
            </div>
            <div className='space-y-2'>
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value='active'>Ativo</SelectItem>
                  <SelectItem value='inactive'>Inativo</SelectItem>
                  <SelectItem value='deleted'>Deletado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className='flex items-center space-x-2'>
              <Checkbox id='eu-admin' checked={isAdmin} onCheckedChange={v=> setIsAdmin(!!v)} />
              <Label htmlFor='eu-admin' className='cursor-pointer'>Administrador</Label>
            </div>
          </div>
        )}
        <DialogFooter className='gap-2'>
          <Button type='button' variant='outline' disabled={disabled} onClick={()=> onOpenChange(false)}>Cancelar</Button>
          <Button type='button' disabled={disabled || !name.trim()} onClick={handleSave} className='min-w-28'>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
