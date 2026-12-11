import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PriorityBadgeProps {
  priority: "low" | "medium" | "high" | "urgent";
  className?: string;
}

const priorityConfig = {
  low: {
    label: "Baixa",
    className: "bg-status-closed-bg text-status-closed border-status-closed/20",
  },
  medium: {
    label: "Média", 
    className: "bg-status-progress-bg text-status-progress border-status-progress/20",
  },
  high: {
    label: "Alta",
    className: "bg-status-open-bg text-status-open border-status-open/20",
  },
  urgent: {
    label: "Urgente",
    className: "bg-status-urgent-bg text-status-urgent border-status-urgent/20",
  },
};

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const config = priorityConfig[priority];
  
  return (
    <Badge 
      variant="outline" 
      className={cn(config.className, className)}
    >
      {config.label}
    </Badge>
  );
}