import { useState } from 'react';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuthFetch } from '@/lib/auth-fetch';

interface DeleteTicketConfirmProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ticketId: string | null;
  onDeleted: () => void;
}

export function DeleteTicketConfirm({ open, onOpenChange, ticketId, onDeleted }: DeleteTicketConfirmProps){
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const authFetch = useAuthFetch();

  async function handleDelete(){
    if(!ticketId) return;
    setLoading(true);
    try {
  const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
  const base = rawBase.replace(/\/$/, '');
  const url = /\/api$/i.test(base) ? `${base}/Tickets/${ticketId}` : `${base}/api/Tickets/${ticketId}`;
  const res = await authFetch(url, { method:'DELETE' });
      if(res.status === 204){
        toast({ title:'Ticket excluído', description:'O ticket foi removido.' });
        onOpenChange(false);
        onDeleted();
      } else if(res.status === 404){
        throw new Error('Ticket não encontrado');
      } else {
        throw new Error('Falha ao excluir');
      }
    } catch(err:any){
      toast({ title:'Erro', description: err.message || 'Falha ao excluir', variant:'destructive' });
    } finally { setLoading(false); }
  }

  return (
    <AlertDialog open={open} onOpenChange={v=>!loading && onOpenChange(v)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir Ticket</AlertDialogTitle>
          <AlertDialogDescription>Esta ação fará com que o ticket não apareça mais nas listas. Deseja continuar?</AlertDialogDescription>
          {ticketId && <p className='text-[11px] text-muted-foreground'>ID/Código: <span className='font-mono'>{ticketId}</span></p>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction disabled={loading} onClick={handleDelete} className='bg-destructive hover:bg-destructive/90'>
            {loading ? 'Excluindo...' : 'Excluir'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
