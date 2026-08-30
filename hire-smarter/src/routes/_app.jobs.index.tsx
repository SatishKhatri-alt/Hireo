import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/Badges";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTransition } from "@/components/layout/PageTransition";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/jobs/")({
  head: () => ({ meta: [{ title: "Jobs — Hireo" }] }),
  component: JobsPage,
});

function JobsPage() {
  const { data: jobs = [], isLoading } = useQuery({ queryKey: ["jobs"], queryFn: api.getJobs });

  return (
    <PageTransition>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Jobs</h1>
          <p className="mt-1 text-muted-foreground">{jobs.length} postings across your workspace.</p>
        </div>
        <Button asChild className="bg-gradient-primary shadow-glow hover:opacity-95">
          <Link to="/jobs/create"><Plus className="mr-2 h-4 w-4" />Create Job</Link>
        </Button>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search jobs..." className="pl-8" />
        </div>
      </div>

      {isLoading ? (
        <div className="mt-6 grid md:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-52" />)}</div>
      ) : (
        <div className="mt-6 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs.map((j) => (
            <Link key={j.id} to="/jobs/$id" params={{ id: j.id }} className="group">
              <Card className="border-border/60 shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-base h-full">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-muted-foreground">{j.department}</div>
                      <h3 className="mt-0.5 font-semibold tracking-tight group-hover:text-primary transition-base">{j.role_title}</h3>
                    </div>
                    <StatusBadge status={j.status} />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{j.raw_job_description}</p>
                  <div className="mt-5 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{j.experience_min}–{j.experience_max} yrs</span>
                      <span>·</span>
                      <span className="capitalize">{j.work_mode?.replace("_", " ")}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(j.required_skills || []).slice(0, 4).map((s) => (
                      <span key={s} className="rounded-md bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">{s}</span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
