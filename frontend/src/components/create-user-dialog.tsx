import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useAuthFetch } from '@/lib/auth-fetch';

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: () => void; // refresh list callback
}

export function CreateUserDialog({ open, onOpenChange, onCreated }: CreateUserDialogProps){
  const { toast } = useToast();
  const authFetch = useAuthFetch();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => { setName(''); setEmail(''); setPassword(''); setIsAdmin(false); };

  const handleSubmit = async () => {
    if(!name.trim() || !email.trim() || !password.trim()){
      toast({ title:'Campos obrigatórios', description:'Preencha nome, email e senha', variant:'destructive' });
      return;
    }
    if (password.length < 12 || password.length > 128) {
      toast({ title: 'Senha invalida', description: 'Use de 12 a 128 caracteres.', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
      const base = rawBase.replace(/\/$/, '') || window.location.origin;
      const url = /\/api$/i.test(base) ? `${base}/Accounts` : `${base}/api/Accounts`;
      const res = await authFetch(url, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ name, email, password, isAdmin }) });
      if(!res.ok){
        const text = await res.text();
        throw new Error(text || 'Falha ao criar usuário');
      }
      toast({ title:'Usuário criado', description:'Usuário cadastrado com sucesso.' });
      onCreated();
      onOpenChange(false);
      reset();
    } catch(err:any){
      toast({ title:'Erro', description: err.message || 'Falha ao criar', variant:'destructive' });
    } finally { setSubmitting(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(v)=>{ if(!submitting) { onOpenChange(v); if(!v) reset(); } }}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Novo Usuário</DialogTitle>
          <DialogDescription>Cadastre um novo usuário do sistema.</DialogDescription>
        </DialogHeader>
        <div className='space-y-4 py-2'>
          <div className='space-y-2'>
            <Label htmlFor='cu-name'>Nome</Label>
            <Input id='cu-name' value={name} maxLength={100} onChange={e=>setName(e.target.value)} placeholder='Nome completo'/>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='cu-email'>Email</Label>
            <Input id='cu-email' type='email' value={email} maxLength={200} onChange={e=>setEmail(e.target.value)} placeholder='email@exemplo.com'/>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='cu-pass'>Senha</Label>
            <Input id='cu-pass' type='password' value={password} minLength={12} maxLength={128} onChange={e=>setPassword(e.target.value)} placeholder='Senha temporária'/>
          </div>
          <div className='flex items-center space-x-2'>
            <Checkbox id='cu-admin' checked={isAdmin} onCheckedChange={(v)=> setIsAdmin(!!v)} />
            <Label htmlFor='cu-admin' className='cursor-pointer'>Administrador</Label>
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button type='button' variant='outline' disabled={submitting} onClick={()=>{ onOpenChange(false); }}>Cancelar</Button>
          <Button type='button' disabled={submitting || !name.trim() || !email.trim() || !password.trim()} onClick={handleSubmit} className='min-w-28'>
            {submitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
