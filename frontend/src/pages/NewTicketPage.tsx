import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // ainda usado para prioridade
import { CategoryAutocomplete } from "@/components/category-autocomplete";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Paperclip, Send, AlertCircle, Loader2, X, FileText, File } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";

const schema = z.object({
  title: z.string().min(5, "Título mínimo 5 caracteres").max(120),
  description: z.string().min(10, "Descrição mínima 10 caracteres").max(5000),
  priority: z.enum(["Low", "Medium", "High", "Urgent"], { error: "Selecione a prioridade" }),
  categoryId: z.string().uuid({ message: "Selecione uma categoria" })
});

type FormValues = z.infer<typeof schema>;

export default function NewTicketPage() {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
  defaultValues: { title: "", description: "", priority: "Medium", categoryId: undefined as any }
  });
  const { toast } = useToast();
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [openCatDialog, setOpenCatDialog] = useState(false);
  const [creatingCat, setCreatingCat] = useState(false);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  // ================= Attachments =================
  interface PendingAttachment { id: string; file: File; status: 'pending'|'uploading'|'done'|'error'; url?: string; error?: string; preview?: string; }
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const maxFiles = 10; const maxSize = 10 * 1024 * 1024; // 10MB
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function compressImage(file: File): Promise<File> {
    // Only attempt compression for large images >1MB and not already a highly compressed format (skip gif)
    if (file.size < 1_000_000) return file;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || ['gif'].includes(ext)) return file;
    return new Promise<File>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 1920; const maxH = 1080;
        let { width, height } = img;
        const ratio = Math.min(1, maxW / width, maxH / height);
        if (ratio < 1) { width = Math.round(width * ratio); height = Math.round(height * ratio); }
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(file); return; }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(blob => {
          if (!blob) { resolve(file); return; }
            // Use jpeg for better compression if original is very large or png; keep webp if original is webp
            const targetExt = ext === 'webp' ? 'webp' : 'jpeg';
            const name = file.name.replace(/\.[^.]+$/, '') + '.compressed.' + targetExt;
            const mime = targetExt === 'webp' ? 'image/webp' : 'image/jpeg';
            const compressed = new globalThis.File([blob], name, { type: mime, lastModified: Date.now() });
            resolve(compressed.size < file.size ? compressed : file);
        }, ext === 'webp' ? 'image/webp' : 'image/jpeg', 0.82);
      };
      img.onerror = () => resolve(file);
      const fr = new FileReader();
      fr.onload = e => { img.src = e.target?.result as string; };
      fr.readAsDataURL(file);
    });
  }

  const addFiles = async (fl: FileList | null) => {
    if (!fl) return;
    const existing = attachments.length;
    const batch: PendingAttachment[] = [];
    for (let i=0;i<fl.length;i++) {
      let f = fl.item(i)!;
      if (existing + batch.length >= maxFiles) break;
      if (f.size > maxSize) { toast({ title:'Arquivo ignorado', description:`${f.name} > 10MB`, variant:'destructive' }); continue; }
      const id = crypto.randomUUID();
      const ext = f.name.split('.').pop()?.toLowerCase();
      const isImg = !!ext && ['png','jpg','jpeg','gif','webp'].includes(ext);
      if (isImg) {
        // Attempt compression (await) so preview shows compressed size if changed
        const before = f.size;
        f = await compressImage(f);
        if (f.size < before) {
          toast({ title:'Imagem comprimida', description: `${(before/1024).toFixed(0)}KB → ${(f.size/1024).toFixed(0)}KB` });
        }
      }
      if (isImg) {
        const reader = new FileReader();
        reader.onload = e => setAttachments(prev => prev.map(a => a.id===id? { ...a, preview: e.target?.result as string }: a));
        reader.readAsDataURL(f);
      }
      batch.push({ id, file: f, status: 'pending' });
    }
    if (batch.length) setAttachments(prev => [...prev, ...batch]);
  };
  const removeAttachment = (id: string) => setAttachments(p => p.filter(a => a.id!==id));
  const uploadSequential = async (ticketId: string) => {
    if (!attachments.length) return;
    const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || "";
    const base = rawBase.replace(/\/$/, "");
    const urlBase = /\/api$/i.test(base) ? `${base}/Tickets/${ticketId}/attachments` : `${base}/api/Tickets/${ticketId}/attachments`;
    for (const att of attachments) {
      if (att.status !== 'pending' && att.status !== 'error') continue;
      setAttachments(prev => prev.map(a => a.id===att.id? { ...a, status:'uploading', error:undefined }: a));
      const fd = new FormData();
      fd.append('files', att.file);
      try {
        const res = await fetch(urlBase, { method:'POST', headers:{ Authorization:`Bearer ${accessToken}` }, body: fd });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const first = Array.isArray(json) ? json[0] : json;
        setAttachments(prev => prev.map(a => a.id===att.id? { ...a, status:'done', url:first?.url }: a));
      } catch(e:any) {
        setAttachments(prev => prev.map(a => a.id===att.id? { ...a, status:'error', error:e.message }: a));
      }
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (!accessToken) return;
      try {
        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || "";
        const base = rawBase.replace(/\/$/, "");
        const url = /\/api$/i.test(base) ? `${base}/TicketCategories` : `${base}/api/TicketCategories`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
        if (res.ok) {
          const json = await res.json();
          if (active && json?.success && Array.isArray(json.data)) {
            setCategories(json.data.map((c: any) => ({ id: c.id, name: c.name })));
          }
        }
      } catch {
        // silencioso, opcional log
      } finally {
        if (active) setLoadingCategories(false);
      }
    })();
    return () => { active = false; };
  }, [accessToken]);

  const onSubmit = async (values: FormValues) => {
    if (!accessToken) return;
    setSubmitting(true);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || "";
      const base = rawBase.replace(/\/$/, "");
      const url = /\/api$/i.test(base) ? `${base}/Tickets` : `${base}/api/Tickets`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          title: values.title,
          description: values.description,
          priority: values.priority,
          categoryId: values.categoryId || null
        })
      });
      let data: any = null;
      try { data = await response.json(); } catch { /* sem body válido */ }
      if (!response.ok) {
        const msg = data?.errors?.[0]?.message || data?.message || "Falha ao criar";
        toast({ title: "Erro", description: msg, variant: "destructive" });
        return;
      }
      // Backend retorna diretamente o objeto do ticket criado (ex: { id, title, ... }) em caso de sucesso.
      // Consideramos sucesso se status HTTP ok e houver um id.
      const createdId = data?.id;
      if (!createdId) {
        toast({ title: "Aviso", description: "Ticket criado, mas resposta inesperada.", variant: "default" });
        navigate('/tickets');
        return;
      }
      toast({ title:'Ticket criado', description: attachments.length? 'Enviando anexos...' : 'Seu ticket foi registrado com sucesso.' });
      if (attachments.length) {
        await uploadSequential(createdId);
        const errors = attachments.filter(a => a.status==='error').length;
        toast({ title:'Upload de anexos', description: errors? `${attachments.length-errors} enviado(s), ${errors} falhou(aram)` : `${attachments.length} arquivo(s) anexado(s)`, variant: errors? 'destructive':'default' });
      }
      navigate(`/tickets/${data?.code || createdId}`);
    } catch (e) {
      toast({ title: "Erro", description: "Erro de rede ao criar o ticket", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <main className="flex-1">
          <div className="flex-1 space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center gap-4">
              <SidebarTrigger showOnlyWhenCollapsed={false} />
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Novo Ticket</h1>
                <p className="text-muted-foreground">
                  Crie um novo ticket para reportar problemas ou solicitar suporte
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Formulário Principal */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Detalhes do Ticket</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <FormField name="title" control={form.control} render={({ field }) => (
                        <FormItem>
                          <FormLabel>Título do Ticket *</FormLabel>
                          <FormControl>
                            <Input placeholder="Descreva brevemente o problema ou solicitação..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField name="priority" control={form.control} render={({ field }) => (
                          <FormItem>
                            <FormLabel>Prioridade *</FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecione a prioridade" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Low">Baixa</SelectItem>
                                <SelectItem value="Medium">Média</SelectItem>
                                <SelectItem value="High">Alta</SelectItem>
                                <SelectItem value="Urgent">Urgente</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField name="categoryId" control={form.control} render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center justify-between gap-2">
                              <FormLabel className="mb-0">Categoria</FormLabel>
                              <Dialog open={openCatDialog} onOpenChange={setOpenCatDialog}>
                                <DialogTrigger asChild>
                                  <Button type="button" variant="outline" size="sm" className="h-7 px-2">Nova</Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md">
                                  <DialogHeader>
                                    <DialogTitle>Nova Categoria</DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4 py-2">
                                    <div className="space-y-2">
                                      <Label htmlFor="newCatName">Nome *</Label>
                                      <Input id="newCatName" value={catName} onChange={e => setCatName(e.target.value)} placeholder="Ex: Financeiro" autoFocus />
                                    </div>
                                    <div className="space-y-2">
                                      <Label htmlFor="newCatDesc">Descrição</Label>
                                      <Textarea id="newCatDesc" value={catDesc} onChange={e => setCatDesc(e.target.value)} placeholder="Descrição curta (opcional)" />
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button type="button" variant="outline" disabled={creatingCat} onClick={() => setOpenCatDialog(false)}>Cancelar</Button>
                                    <Button type="button" disabled={creatingCat || catName.trim().length < 2} onClick={async () => {
                                      if (!accessToken) return; 
                                      setCreatingCat(true);
                                      try {
                                        const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || "";
                                        const base = rawBase.replace(/\/$/, "");
                                        const url = /\/api$/i.test(base) ? `${base}/TicketCategories` : `${base}/api/TicketCategories`;
                                        const res = await fetch(url, {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
                                          body: JSON.stringify({ name: catName, description: catDesc || null })
                                        });
                                        const json = await res.json();
                                        if (!res.ok || !json?.success) {
                                          toast({ title: 'Erro', description: json?.errors?.[0]?.message || 'Falha ao criar categoria', variant: 'destructive' });
                                        } else {
                                          const newCat = { id: json.data.id as string, name: json.data.name as string };
                                          setCategories(prev => [...prev, newCat].sort((a,b)=>a.name.localeCompare(b.name)));
                                          field.onChange(newCat.id);
                                          toast({ title: 'Categoria criada', description: 'Categoria adicionada com sucesso.' });
                                          setOpenCatDialog(false);
                                          setCatName("");
                                          setCatDesc("");
                                        }
                                      } catch {
                                        toast({ title: 'Erro', description: 'Erro de rede ao criar categoria', variant: 'destructive' });
                                      } finally {
                                        setCreatingCat(false);
                                      }
                                    }}>{creatingCat ? 'Criando...' : 'Criar'}</Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            </div>
                            <CategoryAutocomplete
                              value={field.value}
                              onChange={(val) => field.onChange(val)}
                              allowNone={false}
                              disabled={loadingCategories}
                            />
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>

                      <FormField name="description" control={form.control} render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descrição Detalhada *</FormLabel>
                          <FormControl>
                            <Textarea className="min-h-32" placeholder="Detalhes do problema, passos para reproduzir..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />

                      {/* Attachments UI */}
                      <div className="space-y-4">
                        <div>
                          <Label className="mb-2 flex items-center gap-2"><Paperclip className="h-4 w-4" /> Anexos (opcional)</Label>
                          <div
                            onDragOver={(e)=> { e.preventDefault(); e.dataTransfer.dropEffect='copy'; }}
                            onDrop={(e)=> { e.preventDefault(); addFiles(e.dataTransfer.files); }}
                            className="border border-dashed rounded-md p-4 text-sm text-muted-foreground flex flex-col items-center gap-2 cursor-pointer hover:bg-muted/50"
                            onClick={()=> inputRef.current?.click()}
                          >
                            <input ref={inputRef} type="file" multiple onChange={async e=> { await addFiles(e.target.files); e.target.value=''; }} className="hidden" />
                            <span>Arraste arquivos ou clique para selecionar (máx 10 • 10MB cada)</span>
                            <Button type="button" variant="outline" size="sm">Selecionar</Button>
                          </div>
                          {attachments.length > 0 && (
                            <div className="mt-4 space-y-2">
                              {attachments.map(att => {
                                const ext = att.file.name.split('.').pop()?.toLowerCase();
                                const isImg = !!ext && ['png','jpg','jpeg','gif','webp'].includes(ext);
                                const isPdf = ext === 'pdf';
                                return (
                                  <div key={att.id} className="flex items-center gap-3 p-2 border rounded-md bg-card text-xs">
                                    <div className="w-12 h-12 flex items-center justify-center rounded bg-muted overflow-hidden">
                                      {isImg && att.preview && <img src={att.preview} alt={att.file.name} className="object-cover w-full h-full" />}
                                      {isPdf && <FileText className="h-6 w-6 text-muted-foreground" />}
                                      {!isImg && !isPdf && <File className="h-6 w-6 text-muted-foreground" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="font-medium truncate">{att.file.name}</div>
                                      <div className="text-muted-foreground truncate">{(att.file.size/1024).toFixed(1)} KB • {att.status}</div>
                                      {att.error && <div className="text-destructive">{att.error}</div>}
                                    </div>
                                    {att.status === 'error' && (
                                      <Button variant="outline" size="sm" onClick={()=> setAttachments(prev => prev.map(a => a.id===att.id ? { ...a, status:'pending', error:undefined } : a))}>Retry</Button>
                                    )}
                                    {att.status !== 'uploading' && (
                                      <button className="text-muted-foreground hover:text-destructive" onClick={()=> removeAttachment(att.id)} title="Remover">
                                        <X className="h-4 w-4" />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-4 pt-2">
                          <Button type="submit" className="gap-2 flex-1" disabled={submitting}>
                            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            {submitting ? "Enviando..." : "Criar Ticket"}
                          </Button>
                          <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={submitting}>Cancelar</Button>
                        </div>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>

              {/* Informações Adicionais */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Dicas para um Bom Ticket</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <h4 className="font-medium mb-1">Seja Específico</h4>
                      <p className="text-muted-foreground">
                        Descreva claramente o problema e como reproduzi-lo.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Anexe Evidências</h4>
                      <p className="text-muted-foreground">
                        Screenshots ou documentos que ilustrem o problema.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Defina Prioridade</h4>
                      <p className="text-muted-foreground">
                        Escolha a prioridade baseada no impacto no seu trabalho.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}