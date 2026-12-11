import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type NormalizedStatus = "open" | "progress" | "resolved" | "closed";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusConfig: Record<NormalizedStatus, { label: string; className: string }> = {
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

function normalizeStatus(raw?: string | null): NormalizedStatus {
  switch ((raw || "").toLowerCase()) {
    case "inprogress":
    case "in-progress":
    case "progress":
      return "progress";
    case "resolved":
      return "resolved";
    case "closed":
      return "closed";
    default:
      return "open";
  }
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[normalizeStatus(status)];

  return (
    <Badge
      variant="outline"
      className={cn(config.className, className)}
    >
      {config.label}
    </Badge>
  );
}
