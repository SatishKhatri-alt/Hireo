import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DecisionBadge } from "@/components/shared/Badges";
import { ScoreDonut } from "@/components/shared/Score";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTransition } from "@/components/layout/PageTransition";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/candidates/")({
  head: () => ({ meta: [{ title: "Candidates — Hireo" }] }),
  component: CandidatesPage,
});

function CandidatesPage() {
  const { data: jobs = [] } = useQuery({ queryKey: ["jobs"], queryFn: api.getJobs });

  // Fetch candidates for all jobs
  const { data: allCandidates = [], isLoading } = useQuery({
    queryKey: ["all-candidates", jobs.map(j => j.id)],
    queryFn: async () => {
      if (!jobs.length) return [];
      const results = await Promise.all(jobs.map(j => api.getCandidatesForJob(j.id).catch(() => ({ candidates: [] }))));
      return results.flatMap(r => r.candidates || []);
    },
    enabled: jobs.length > 0,
  });

  const jobMap = Object.fromEntries(jobs.map(j => [j.id, j]));

  return (
    <PageTransition>
      <h1 className="text-3xl font-semibold tracking-tight">All candidates</h1>
      <p className="mt-1 text-muted-foreground">{allCandidates.length} candidates across {jobs.length} jobs.</p>

      <div className="mt-6 relative max-w-md">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search candidates..." className="pl-8" />
      </div>

      {isLoading ? (
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-48" />)}</div>
      ) : (
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allCandidates.map((c) => {
            const job = jobMap[c.job_id];
            return (
              <Card key={c.candidate_id} className="border-border/60 shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-base">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <ScoreDonut value={c.final_score || 0} size={72} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold truncate">{c.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{c.email}</div>
                      <div className="text-xs text-muted-foreground mt-1">{job?.role_title}</div>
                      {c.decision && <div className="mt-2"><DecisionBadge decision={c.decision} /></div>}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1">
                    {(c.skills_matched || []).slice(0, 3).map((s) => <span key={s} className="text-[10px] rounded bg-success/10 text-success px-1.5 py-0.5">{s}</span>)}
                    {(c.skills_missing || []).slice(0, 2).map((s) => <span key={s} className="text-[10px] rounded bg-destructive/10 text-destructive px-1.5 py-0.5">-{s}</span>)}
                  </div>
                  <div className="mt-4">
                    <Button asChild size="sm" variant="outline" className="w-full">
                      <Link to="/candidates/$id" params={{ id: c.candidate_id }}>View profile</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
