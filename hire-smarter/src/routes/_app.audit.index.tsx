import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTransition } from "@/components/layout/PageTransition";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/audit/")({
  head: () => ({ meta: [{ title: "Audit — Hireo" }] }),
  component: AuditIndexPage,
});

const actionColor: Record<string, string> = {
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/10 text-destructive border-destructive/30",
  overridden: "bg-warning/20 text-warning-foreground border-warning/40",
  reviewed: "bg-primary/10 text-primary border-primary/30",
  escalated: "bg-accent text-accent-foreground border-border",
};

function AuditIndexPage() {
  const { data: entries = [], isLoading } = useQuery({ queryKey: ["audit-all"], queryFn: () => api.getAllAuditLogs() });

  if (isLoading) return <Skeleton className="h-64" />;

  return (
    <PageTransition>
      <div className="flex items-center gap-3 mb-6">
        <ScrollText className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Audit trail</h1>
          <p className="mt-1 text-muted-foreground">Complete decision history across all candidates.</p>
        </div>
      </div>

      <Card className="border-border/60 shadow-card">
        <CardContent className="p-6">
          {entries.length === 0 ? (
            <div className="text-center text-muted-foreground py-12">
              <ScrollText className="mx-auto h-10 w-10 mb-3 opacity-40" />
              <p>No audit entries yet.</p>
              <p className="text-sm mt-1">Audit logs appear after reviewers take actions on candidates.</p>
            </div>
          ) : (
            <ol className="relative border-l-2 border-border/60 ml-2 space-y-6">
              {entries.map((e) => (
                <li key={e.id} className="relative pl-6">
                  <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-gradient-primary shadow-glow" />
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {e.created_at ? new Date(e.created_at).toLocaleString() : ""}
                    </span>
                    <Badge variant="outline" className={actionColor[e.event_type] ?? ""}>{e.event_type}</Badge>
                    {e.actor_role && <Badge variant="secondary" className="text-[10px]">{e.actor_role}</Badge>}
                    <Link to="/candidates/$id" params={{ id: e.candidate_id }} className="text-xs text-primary hover:underline ml-auto">
                      View candidate
                    </Link>
                  </div>
                  <pre className="mt-2 rounded-lg bg-secondary/40 border border-border/60 p-3 text-xs overflow-x-auto">
{JSON.stringify(e.event_data, null, 2)}
                  </pre>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
