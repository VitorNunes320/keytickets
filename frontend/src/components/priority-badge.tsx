import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type NormalizedPriority = "low" | "medium" | "high" | "urgent";

interface PriorityBadgeProps {
  priority: string;
  className?: string;
}

const priorityConfig: Record<NormalizedPriority, { label: string; className: string }> = {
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

function normalizePriority(raw?: string | null): NormalizedPriority {
  switch ((raw || "").toLowerCase()) {
    case "low":
      return "low";
    case "high":
      return "high";
    case "urgent":
      return "urgent";
    default:
      return "medium";
  }
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const config = priorityConfig[normalizePriority(priority)];

  return (
    <Badge
      variant="outline"
      className={cn(config.className, className)}
    >
      {config.label}
    </Badge>
  );
}
