import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  label, value, delta, icon: Icon, accent = "primary",
}: {
  label: string; value: string | number; delta?: string;
  icon: LucideIcon; accent?: "primary" | "violet" | "success" | "warning";
}) {
  const ring = {
    primary: "bg-primary/10 text-primary",
    violet: "bg-accent-violet/10 text-accent-violet",
    success: "bg-success/10 text-success",
    warning: "bg-warning/20 text-warning-foreground",
  }[accent];
  return (
    <Card className="border-border/60 shadow-card hover:shadow-elevated transition-base hover:-translate-y-0.5">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
            {delta && <p className="mt-1 text-xs text-success">{delta}</p>}
          </div>
          <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", ring)}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
