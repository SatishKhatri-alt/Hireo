import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTransition } from "@/components/layout/PageTransition";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/audit/$id")({
  head: () => ({ meta: [{ title: "Audit trail — Hireo" }] }),
  component: AuditPage,
});

const actionColor: Record<string, string> = {
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/10 text-destructive border-destructive/30",
  overridden: "bg-warning/20 text-warning-foreground border-warning/40",
  reviewed: "bg-primary/10 text-primary border-primary/30",
  escalated: "bg-accent text-accent-foreground border-border",
};

function AuditPage() {
  const { id } = Route.useParams();
  const { data: entries = [], isLoading } = useQuery({ queryKey: ["audit", id], queryFn: () => api.getAuditTrail(id) });

  if (isLoading) return <Skeleton className="h-64" />;

  return (
    <PageTransition>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
        <Link to="/candidates/$id" params={{ id }}><ArrowLeft className="mr-1 h-4 w-4" />Back</Link>
      </Button>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Audit trail</h1>
          <p className="mt-1 text-muted-foreground">Every decision, every actor.</p>
        </div>
        <Button variant="outline"><Download className="mr-1 h-4 w-4" />Export CSV</Button>
      </div>

      <Card className="mt-8 border-border/60 shadow-card">
        <CardContent className="p-6">
          {entries.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">No audit entries yet.</div>
          ) : (
            <ol className="relative border-l-2 border-border/60 ml-2 space-y-6">
              {entries.map((e) => (
                <li key={e.id} className="relative pl-6">
                  <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-gradient-primary shadow-glow" />
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground tabular-nums">{e.created_at ? new Date(e.created_at).toLocaleString() : ""}</span>
                    <Badge variant="outline" className={actionColor[e.event_type] ?? ""}>{e.event_type}</Badge>
                    {e.actor_role && <Badge variant="secondary" className="text-[10px]">{e.actor_role}</Badge>}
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
