import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuthFetch } from '@/lib/auth-fetch';

const statusOptions: { value: 'open'|'progress'|'resolved'|'closed'; label: string }[] = [
  { value: 'open', label: 'Aberto' },
  { value: 'progress', label: 'Em Andamento' },
  { value: 'resolved', label: 'Resolvido' },
  { value: 'closed', label: 'Fechado' },
];

const uiToBackend: Record<string,string> = { open:'Open', progress:'InProgress', resolved:'Resolved', closed:'Closed' };

export interface StatusUpdateDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  ticketId: string | null;
  currentStatus: 'open'|'progress'|'resolved'|'closed' | null;
  onUpdated: (newStatus: 'open'|'progress'|'resolved'|'closed', updatedAt: string) => void;
}

export function StatusUpdateDialog({ open, onOpenChange, ticketId, currentStatus, onUpdated }: StatusUpdateDialogProps){
  const [value, setValue] = useState<typeof statusOptions[number]['value'] | null>(currentStatus);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const authFetch = useAuthFetch();

  useEffect(()=>{
    if(open){
      setValue(currentStatus);
    }
  }, [open, currentStatus]);

  async function handleSave(){
    if(!ticketId || !value) return;
    setSaving(true);
    try {
    const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || '';
    const base = rawBase.replace(/\/$/, '');
    const url = /\/api$/i.test(base) ? `${base}/Tickets/${ticketId}/status` : `${base}/api/Tickets/${ticketId}/status`;
    const res = await authFetch(url, { method:'PATCH', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ status: uiToBackend[value] }) });
      if(!res.ok){ throw new Error('Falha ao atualizar status'); }
      onUpdated(value, new Date().toISOString());
      toast({ title:'Status atualizado', description:`Status alterado para ${statusOptions.find(s=>s.value===value)?.label}`});
      onOpenChange(false);
    } catch(e:any){
      toast({ title:'Erro', description: e.message || 'Erro ao atualizar status', variant:'destructive'});
    } finally { setSaving(false);}  
  }

  return (
  <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Alterar Status</DialogTitle>
        </DialogHeader>
        <div className='py-2 space-y-4'>
          <RadioGroup value={value ?? ''} onValueChange={(v)=>setValue(v as any)} className='grid gap-3'>
            {statusOptions.map(opt => (
              <Label key={opt.value} className='flex items-center gap-3 cursor-pointer rounded-md border p-3 hover:bg-accent'>
                <RadioGroupItem value={opt.value} />
                <span>{opt.label}</span>
              </Label>
            ))}
          </RadioGroup>
        </div>
        <DialogFooter className='gap-2'>
          <Button type='button' variant='outline' disabled={saving} onClick={()=>onOpenChange(false)}>Cancelar</Button>
          <Button type='button' disabled={saving || !value || value===currentStatus} onClick={handleSave}>{saving?'Salvando...':'Salvar'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
