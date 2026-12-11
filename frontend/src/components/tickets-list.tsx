import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  MoreHorizontal, 
  User, 
  Calendar,
  Clock,
  Eye,
  Pencil,
  UserPlus,
  ArrowRight,
  Trash2
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/status-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { AssignUserDialog } from "@/components/assign-user-dialog";
import { EditTicketDialog } from "@/components/edit-ticket-dialog";
import { DeleteTicketConfirm } from "@/components/delete-ticket-confirm";
import { StatusUpdateDialog } from "@/components/status-update-dialog";

interface Ticket {
  id: string;
  code: string; // new human friendly code
  title: string;
  status: "open" | "progress" | "resolved" | "closed";
  priority: "low" | "medium" | "high" | "urgent";
  assignee: string;
  createdBy: string;
  category?: string | null;
  created: string;
  lastUpdate: string;
}

interface TicketsListProps {
  tickets: Ticket[];
  showActions?: boolean; // full action menu (edit/assign/etc)
  onLocalUpdate?: (id: string, partial: Partial<Ticket>) => void;
  compact?: boolean; // compact row for dashboard recent tickets
  showCopyCode?: boolean; // force copy button near code
  quickMenuOnly?: boolean; // only a minimal 3-dots menu (view + copy)
}

export function TicketsList({ tickets, showActions = true, onLocalUpdate, compact = false, showCopyCode = false, quickMenuOnly = false }: TicketsListProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-4">
      {tickets.map((ticket) => {
        const metaRow = (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-muted-foreground tracking-tight flex items-center gap-1">
              {ticket.code}
              {(showCopyCode || compact) && (
                <button
                  onClick={() => { navigator.clipboard.writeText(ticket.code); toast({ title: 'Código copiado', description: ticket.code }); }}
                  className="text-[10px] px-1.5 py-0.5 border rounded hover:bg-accent transition-colors"
                  title="Copiar código"
                >Copiar</button>
              )}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            {ticket.category && (
              <Badge variant="secondary" className="text-[10px] font-medium px-2 py-0.5">{ticket.category}</Badge>
            )}
          </div>
        );

        const footerInfo = !compact && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <User className="h-3 w-3" />
              <span>Criado por {ticket.createdBy}</span>
            </div>
            <div className="flex items-center gap-1">
              <UserPlus className="h-3 w-3" />
              <span>{ticket.assignee || 'Não atribuído'}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <span>Criado em: {formatDate(ticket.created)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>Atualizado: {formatDate(ticket.lastUpdate)}</span>
            </div>
          </div>
        );

        const fullMenu = (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 p-0" aria-label="Ações do ticket">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => navigate(`/tickets/${ticket.id}`)} className="gap-2">
                <Eye className="h-4 w-4" /> Ver Detalhes
              </DropdownMenuItem>
              {!quickMenuOnly && (
                <>
                  <DropdownMenuItem onClick={() => { setSelectedTicket(ticket); setEditOpen(true); }} className="gap-2">
                    <Pencil className="h-4 w-4" /> Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedTicket(ticket); setAssignDialogOpen(true); }} className="gap-2">
                    <UserPlus className="h-4 w-4" /> Atribuir
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedTicket(ticket); setStatusDialogOpen(true); }} className="gap-2">
                    <ArrowRight className="h-4 w-4" /> Alterar Status
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSelectedTicket(ticket); setDeleteOpen(true); }} className="gap-2 text-destructive focus:text-destructive">
                    <Trash2 className="h-4 w-4" /> Excluir
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem onClick={() => { navigator.clipboard.writeText(ticket.code); toast({ title: 'Código copiado', description: ticket.code }); }} className="gap-2">
                <Pencil className="h-4 w-4 rotate-90" /> Copiar Código
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );

        return (
          <div
            key={ticket.id}
            className={`border rounded-lg bg-card hover:shadow-sm transition-colors group ${compact ? 'p-4' : 'p-5'}`}
          >
            <div className="flex justify-between gap-4">
              <div className="flex-1 min-w-0 space-y-3">
                {metaRow}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                    className="block text-left w-full font-semibold text-foreground hover:text-primary transition-colors truncate"
                  >
                    {ticket.title}
                  </button>
                  {!showCopyCode && !compact && (
                    <button
                      onClick={() => { navigator.clipboard.writeText(ticket.code); toast({ title: 'Código copiado', description: ticket.code }); }}
                      className="text-[10px] px-2 py-0.5 border rounded hover:bg-accent transition-colors"
                      title="Copiar código"
                    >Copiar</button>
                  )}
                </div>
                {footerInfo}
              </div>
              {(showActions || quickMenuOnly) && (
                <div className="shrink-0 self-start">{fullMenu}</div>
              )}
            </div>
          </div>
        );
      })}
      <StatusUpdateDialog 
        open={statusDialogOpen} 
        onOpenChange={setStatusDialogOpen}
        ticketId={selectedTicket?.id || null}
        currentStatus={selectedTicket?.status || null}
        onUpdated={(newStatus, updatedAt) => {
          if(selectedTicket){
            onLocalUpdate?.(selectedTicket.id, { status: newStatus as Ticket['status'], lastUpdate: updatedAt });
          }
        }}
      />
      <AssignUserDialog 
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        ticketId={selectedTicket?.id || null}
        currentAssignee={selectedTicket?.assignee}
        onAssigned={(name) => {
          if(selectedTicket){
            onLocalUpdate?.(selectedTicket.id, { assignee: name || 'Não atribuído' });
          }
        }}
      />
      <EditTicketDialog 
        open={editOpen}
        onOpenChange={setEditOpen}
        ticketId={selectedTicket?.id || null}
        initial={selectedTicket ? { title: selectedTicket.title, description: 'Descrição indisponível no contexto da lista', priority: selectedTicket.priority } : null}
        onUpdated={(changes) => {
          if(selectedTicket){
            onLocalUpdate?.(selectedTicket.id, { ...changes });
          }
        }}
      />
      <DeleteTicketConfirm 
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        ticketId={selectedTicket?.id || null}
        onDeleted={() => {
          if(selectedTicket){
            onLocalUpdate?.(selectedTicket.id, { title: '(Excluído)' });
          }
        }}
      />
    </div>
  );
}