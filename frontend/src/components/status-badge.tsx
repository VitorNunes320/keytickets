import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "open" | "progress" | "resolved" | "closed";
  className?: string;
}

const statusConfig = {
  open: {
    label: "Aberto",
    className: "bg-status-open-bg text-status-open border-status-open/20",
  },
  progress: {
    label: "Em Andamento", 
    className: "bg-status-progress-bg text-status-progress border-status-progress/20",
  },
  resolved: {
    label: "Resolvido",
    className: "bg-status-resolved-bg text-status-resolved border-status-resolved/20",
  },
  closed: {
    label: "Fechado",
    className: "bg-status-closed-bg text-status-closed border-status-closed/20",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <Badge 
      variant="outline" 
      className={cn(config.className, className)}
    >
      {config.label}
    </Badge>
  );
}