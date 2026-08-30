import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Linkedin, MessageCircle, Twitter, CheckCircle2, XCircle, Clock, ExternalLink, GraduationCap, Copy, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge, DecisionBadge } from "@/components/shared/Badges";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreBar } from "@/components/shared/Score";
import { PageTransition } from "@/components/layout/PageTransition";
import { api } from "@/lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/jobs/$id")({
  head: () => ({ meta: [{ title: "Job — Hireo" }] }),
  component: JobDetail,
});

const platformIcon = (p: string) => p === "linkedin" ? Linkedin : p === "discord" ? MessageCircle : Twitter;
const statusIcon = (s: string) => s === "posted" ? CheckCircle2 : s === "failed" ? XCircle : Clock;

function JobDetail() {
  const { id } = Route.useParams();
  const { data: job, isLoading } = useQuery({ queryKey: ["job", id], queryFn: () => api.getJob(id) });
  const { data: shortlist } = useQuery({ queryKey: ["candidates", id], queryFn: () => api.getCandidatesForJob(id) });
  const { data: interviewsData } = useQuery({ queryKey: ["interviews"], queryFn: () => api.getInterviews() });

  if (isLoading || !job) return <Skeleton className="h-96" />;

  const candidates = shortlist?.candidates || [];
  const jobInterview = interviewsData?.interviews?.find((iv) => iv.job_id === id);
  const interviewCandidates = jobInterview?.candidates || [];

  return (
    <PageTransition>
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to="/jobs"><ArrowLeft className="mr-1 h-4 w-4" />All jobs</Link>
      </Button>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-sm text-muted-foreground">{job.company_name}</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{job.role_title}</h1>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge status={job.status} />
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/jobs/$id/edit" params={{ id }}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Link>
        </Button>
      </div>

      <Tabs defaultValue="overview" className="mt-8">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="candidates">Candidates ({candidates.length})</TabsTrigger>
          <TabsTrigger value="exam-links">Exam Links</TabsTrigger>
          <TabsTrigger value="distribution">Distribution</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6 grid lg:grid-cols-2 gap-6">
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-6">
              <h3 className="font-semibold">Job description</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{job.optimized_job_description || "Pending AI optimization..."}</p>
            </CardContent>
          </Card>
          <Card className="border-border/60 shadow-card bg-gradient-to-br from-primary/5 to-accent-violet/5">
            <CardContent className="p-6">
              <h3 className="font-semibold">AI-optimized version</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{job.optimized_job_description || "AI is generating the optimized version..."}</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="candidates" className="mt-6">
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-0">
              {candidates.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">No candidates yet.</div>
              ) : candidates.map((c, i) => (
                <Link key={c.candidate_id} to="/candidates/$id" params={{ id: c.candidate_id }} className="flex items-center justify-between gap-4 p-5 border-b border-border/60 last:border-0 hover:bg-secondary/40 transition-base">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground text-xs font-semibold">
                      {c.name.split(" ").map(p => p[0]).join("")}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="font-medium truncate">{c.name}</div>
                        <span className="text-[10px] text-muted-foreground">#{i+1}</span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{c.email}</div>
                    </div>
                  </div>
                  <div className="hidden md:block w-48"><ScoreBar value={c.final_score || 0} /></div>
                  <div className="flex items-center gap-3">
                    {c.decision && <DecisionBadge decision={c.decision} />}
                    <span className="tabular-nums font-medium w-8 text-right">{c.final_score || 0}</span>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="exam-links" className="mt-6">
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-6">
              <h3 className="font-semibold flex items-center gap-2"><GraduationCap className="h-4 w-4" />Interview/Exam Links</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-4">Share these links with candidates so they can attend their exam.</p>
              {interviewCandidates.length === 0 ? (
                <p className="text-sm text-muted-foreground">No candidates invited yet.</p>
              ) : (
                <div className="space-y-3">
                  {interviewCandidates.map((c) => {
                    const examUrl = c.session_id ? `${window.location.origin}/take-exam/${c.session_id}` : null;
                    return (
                      <div key={c.candidate_id} className="flex items-center justify-between rounded-lg border border-border/40 p-4">
                        <div>
                          <div className="font-medium text-sm">{c.name}</div>
                          <div className="text-xs text-muted-foreground">{c.email}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          {examUrl ? (
                            <>
                              <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(examUrl); toast.success("Link copied!"); }}>
                                <Copy className="h-3.5 w-3.5 mr-1" />Copy Link
                              </Button>
                              <Button asChild size="sm" variant="default" className="bg-gradient-primary">
                                <Link to="/take-exam/$session_id" params={{ session_id: c.session_id! }}>
                                  <ExternalLink className="h-3.5 w-3.5 mr-1" />Open Exam
                                </Link>
                              </Button>
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">No exam session yet</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="distribution" className="mt-6 grid md:grid-cols-3 gap-4">
          {(job.distributions || []).map((d) => {
            const Icon = platformIcon(d.platform);
            const SIcon = statusIcon(d.status);
            const tone = d.status === "posted" ? "text-success" : d.status === "failed" ? "text-destructive" : "text-warning-foreground";
            return (
              <Card key={d.platform} className="border-border/60 shadow-card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <Icon className="h-6 w-6" />
                    <span className={`inline-flex items-center gap-1 text-xs font-medium capitalize ${tone}`}>
                      <SIcon className="h-3.5 w-3.5" /> {d.status}
                    </span>
                  </div>
                  <div className="mt-4 font-medium capitalize">{d.platform}</div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>
    </PageTransition>
  );
}
