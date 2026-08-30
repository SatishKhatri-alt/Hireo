import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusMap: Record<string, string> = {
  active: "bg-success/15 text-success border-success/30",
  paused: "bg-warning/20 text-warning-foreground border-warning/40",
  closed: "bg-muted text-muted-foreground border-border",
  draft: "bg-secondary text-secondary-foreground border-border",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge variant="outline" className={cn("capitalize font-medium", statusMap[status] ?? "")}>{status}</Badge>;
}

const decisionMap: Record<string, string> = {
  shortlist: "bg-success/15 text-success border-success/30",
  review: "bg-primary/10 text-primary border-primary/30",
  borderline: "bg-warning/20 text-warning-foreground border-warning/40",
  reject: "bg-destructive/10 text-destructive border-destructive/30",
  strong_hire: "bg-success/15 text-success border-success/30",
  hire: "bg-success/10 text-success border-success/20",
  conditional_hire: "bg-warning/20 text-warning-foreground border-warning/40",
  hold: "bg-secondary text-secondary-foreground border-border",
  no_hire: "bg-destructive/10 text-destructive border-destructive/30",
};

export function DecisionBadge({ decision }: { decision: string }) {
  return <Badge variant="outline" className={cn("capitalize font-medium", decisionMap[decision] ?? "")}>{decision.replace("_", " ")}</Badge>;
}
