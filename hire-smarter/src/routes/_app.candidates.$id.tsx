import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, AlertTriangle, CheckCircle2, XCircle, GraduationCap, ScrollText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { DecisionBadge } from "@/components/shared/Badges";
import { ScoreBar, ScoreDonut } from "@/components/shared/Score";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTransition } from "@/components/layout/PageTransition";
import { toast } from "sonner";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/candidates/$id")({
  head: () => ({ meta: [{ title: "Candidate — Hireo" }] }),
  component: CandidateProfile,
});

function CandidateProfile() {
  const { id } = Route.useParams();
  const { data: c, isLoading } = useQuery({ queryKey: ["candidate", id], queryFn: () => api.getCandidate(id) });
  const { data: interviewData } = useQuery({ queryKey: ["candidate-interview", id], queryFn: () => api.getCandidateInterview(id) });

  const interviewCompleted = interviewData?.interview?.status === "completed";

  if (isLoading || !c) return <Skeleton className="h-96" />;

  const scores = [
    { label: "Skill match", value: c.skill_match_score || 0 },
    { label: "Experience", value: c.experience_depth_score || 0 },
    { label: "Projects", value: c.project_quality_score || 0 },
    { label: "GitHub", value: c.github_activity_score || 0 },
    { label: "Domain", value: c.domain_alignment_score || 0 },
    { label: "Communication", value: c.communication_score || 0 },
  ].filter((s) => s.value > 0);

  return (
    <PageTransition>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
        <Link to="/candidates"><ArrowLeft className="mr-1 h-4 w-4" />All candidates</Link>
      </Button>

      {(c.red_flags || []).length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5 mb-6">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <div className="font-medium text-destructive">Red flag detected</div>
              <ul className="mt-1 text-sm text-destructive/90 list-disc pl-5">
                {(c.red_flags || []).map((f: string) => <li key={f}>{f}</li>)}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border/60 shadow-card">
          <CardContent className="p-6">
            <div className="flex items-start gap-5">
              <ScoreDonut value={c.final_score || 0} size={112} />
              <div className="flex-1">
                <h1 className="text-2xl font-semibold tracking-tight">{c.name}</h1>
                <div className="text-sm text-muted-foreground">{c.email}</div>
                <div className="mt-3 flex flex-wrap gap-2 items-center">
                  {c.decision && <DecisionBadge decision={c.decision} />}
                </div>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="font-semibold">Score breakdown</h3>
              <div className="mt-4 space-y-3">
                {scores.map((s) => <ScoreBar key={s.label} {...s} />)}
              </div>
            </div>

            {c.ai_reasoning && (
              <Collapsible className="mt-8">
                <CollapsibleTrigger asChild>
                  <button className="w-full flex items-center justify-between rounded-lg border border-border/60 p-4 hover:bg-secondary/30 transition-base">
                    <div className="text-left">
                      <div className="font-medium">AI reasoning</div>
                      <div className="text-xs text-muted-foreground">Why the model recommended this decision</div>
                    </div>
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-3 rounded-lg bg-secondary/30 border border-border/60 p-4 text-sm leading-relaxed">{c.ai_reasoning}</div>
                </CollapsibleContent>
              </Collapsible>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-6 space-y-4">
              <div>
                <h4 className="text-sm font-semibold flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />Strengths</h4>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {(c.strengths || []).map((s: string) => <li key={s} className="flex gap-2"><span className="text-success">·</span>{s}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold flex items-center gap-2"><XCircle className="h-4 w-4 text-destructive" />Weaknesses</h4>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {(c.weaknesses || []).length ? (c.weaknesses || []).map((s: string) => <li key={s} className="flex gap-2"><span className="text-destructive">·</span>{s}</li>) : <li className="text-xs">No major gaps identified.</li>}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-card">
            <CardContent className="p-6 space-y-3">
              <h4 className="text-sm font-semibold">Skills</h4>
              {(c.skills_matched || []).length > 0 && (
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Matched</div>
                  <div className="flex flex-wrap gap-1">
                    {(c.skills_matched || []).map((s: string) => <span key={s} className="text-xs rounded-md bg-success/10 text-success px-2 py-0.5">{s}</span>)}
                  </div>
                </div>
              )}
              {(c.skills_missing || []).length > 0 && (
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Missing</div>
                  <div className="flex flex-wrap gap-1">
                    {(c.skills_missing || []).map((s: string) => <span key={s} className="text-xs rounded-md bg-destructive/10 text-destructive px-2 py-0.5">{s}</span>)}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {interviewCompleted && (
            <>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => toast.success("Exam started")}>
                  <GraduationCap className="mr-1 h-4 w-4" />Start exam
                </Button>
                <Button asChild variant="ghost" size="icon">
                  <Link to="/audit/$id" params={{ id: c.candidate_id }} aria-label="Audit"><ScrollText className="h-4 w-4" /></Link>
                </Button>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1 bg-success text-success-foreground hover:opacity-90" onClick={() => toast.success("Approved")}>Approve</Button>
                <Button variant="destructive" className="flex-1" onClick={() => toast.error("Rejected")}>Reject</Button>
              </div>
            </>
          )}
          {!interviewCompleted && interviewData?.has_interview && (
            <div className="text-center text-sm text-muted-foreground p-3 border border-border/60 rounded-lg">
              Interview scheduled — actions available after interview is conducted.
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
