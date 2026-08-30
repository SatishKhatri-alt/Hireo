import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, XCircle, RefreshCw, ArrowUpCircle, ScrollText, Mail, User, Briefcase, Brain, Target, TrendingUp, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { DecisionBadge } from "@/components/shared/Badges";
import { ScoreBar, ScoreDonut } from "@/components/shared/Score";
import { PageTransition } from "@/components/layout/PageTransition";
import { toast } from "sonner";
import { api, type CandidateDossier } from "@/lib/api";

export const Route = createFileRoute("/_app/reviews/")({
  head: () => ({ meta: [{ title: "Review queue — Hireo" }] }),
  component: ReviewsPage,
});

function ReviewsPage() {
  const { data: jobs = [] } = useQuery({ queryKey: ["jobs"], queryFn: api.getJobs });
  const [jobId, setJobId] = useState<string>("");
  const activeJobId = jobId || jobs[0]?.id || "";

  const { data: queue, isLoading } = useQuery({
    queryKey: ["review-queue", activeJobId],
    queryFn: () => api.getReviewQueue(activeJobId),
    enabled: !!activeJobId,
  });

  const candidates = queue?.candidates || [];
  const [selected, setSelected] = useState<string>("");
  const currentId = selected || candidates[0]?.candidate_id || "";
  const current = candidates.find((c) => c.candidate_id === currentId);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [notes, setNotes] = useState("");

  const queryClient = useQueryClient();
  const reviewMutation = useMutation({
    mutationFn: api.submitReview,
    onSuccess: (_, vars) => {
      toast.success(`${vars.action} recorded`);
      queryClient.invalidateQueries({ queryKey: ["review-queue"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const doAction = (action: "approve" | "reject" | "escalate") => {
    if (!current) return;
    reviewMutation.mutate({ candidate_id: current.candidate_id, job_id: current.job_id, action, reviewer_role: "hiring_manager", notes: notes || undefined });
  };

  if (isLoading) return <Skeleton className="h-96" />;

  return (
    <PageTransition>
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Candidate Reports</h1>
          <p className="mt-1 text-muted-foreground">Professional candidate assessment reports for approval.</p>
        </div>
        {jobs.length > 0 && (
          <Select value={activeJobId} onValueChange={(v) => { setJobId(v); setSelected(""); }}>
            <SelectTrigger className="w-72"><SelectValue /></SelectTrigger>
            <SelectContent>
              {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.role_title}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Summary stats */}
      {queue && (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total candidates" value={queue.total_candidates} />
          <StatCard label="Pending review" value={queue.pending_review} color="text-warning-foreground" />
          <StatCard label="Approved" value={queue.approved} color="text-success" />
          <StatCard label="Rejected" value={queue.rejected} color="text-destructive" />
        </div>
      )}

      <div className="mt-8 grid lg:grid-cols-[320px_1fr] gap-6">
        {/* Candidate list */}
        <Card className="border-border/60 shadow-card h-fit max-h-[calc(100vh-240px)] overflow-y-auto">
          <CardContent className="p-0">
            {candidates.length === 0 && <div className="p-8 text-center text-muted-foreground">No candidates with score &gt; 50%.</div>}
            {candidates.map((c) => (
              <button key={c.candidate_id} onClick={() => setSelected(c.candidate_id)}
                className={`w-full text-left p-4 border-b border-border/60 last:border-0 transition-base ${currentId === c.candidate_id ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-secondary/40"}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-sm">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.email}</div>
                  </div>
                  <span className="tabular-nums text-lg font-bold text-primary">{c.layer2_summary?.final_score || 0}</span>
                </div>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  {c.combined_recommendation && <DecisionBadge decision={c.combined_recommendation} />}
                  {c.interview_status && (
                    <span className="text-[10px] rounded bg-accent px-1.5 py-0.5 capitalize">{c.interview_status}</span>
                  )}
                  {c.interview_email_sent && <Mail className="h-3 w-3 text-success" />}
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Professional Report */}
        {current ? (
          <CandidateReport
            current={current}
            notes={notes}
            setNotes={setNotes}
            doAction={doAction}
            setOverrideOpen={setOverrideOpen}
            roleName={queue?.role_title || ""}
          />
        ) : (
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-12 text-center text-muted-foreground">
              Select a candidate to view their report.
            </CardContent>
          </Card>
        )}
      </div>

      {current && <OverrideModal open={overrideOpen} onOpenChange={setOverrideOpen} current={current} queryClient={queryClient} />}
    </PageTransition>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <Card className="border-border/60">
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
        <div className={`text-2xl font-bold mt-1 ${color || ""}`}>{value}</div>
      </CardContent>
    </Card>
  );
}

function CandidateReport({ current, notes, setNotes, doAction, setOverrideOpen, roleName }: {
  current: CandidateDossier;
  notes: string;
  setNotes: (s: string) => void;
  doAction: (a: "approve" | "reject" | "escalate") => void;
  setOverrideOpen: (b: boolean) => void;
  roleName: string;
}) {
  const l2 = current.layer2_summary;
  const l3 = current.layer3_summary;
  const breakdown = l2?.score_breakdown;

  return (
    <div className="space-y-6">
      {/* Header — Candidate Identity */}
      <Card className="border-border/60 shadow-card">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-5">
              <ScoreDonut value={l2?.final_score || 0} size={100} />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{current.name}</h2>
                <div className="text-sm text-muted-foreground mt-0.5">{current.email}</div>
                <div className="text-sm text-muted-foreground">Position: <span className="font-medium text-foreground">{roleName}</span></div>
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  {current.combined_recommendation && <DecisionBadge decision={current.combined_recommendation} />}
                  {l3?.hire_recommendation && (
                    <span className="text-xs bg-accent px-2 py-0.5 rounded capitalize">{l3.hire_recommendation.replace("_", " ")}</span>
                  )}
                  {current.interview_status && (
                    <span className="inline-flex items-center gap-1 text-xs rounded-md bg-primary/10 text-primary px-2 py-0.5 capitalize">
                      <User className="h-3 w-3" />Interview: {current.interview_status}
                    </span>
                  )}
                  {current.interview_email_sent && (
                    <span className="inline-flex items-center gap-1 text-xs rounded-md bg-success/10 text-success px-2 py-0.5">
                      <Mail className="h-3 w-3" />Email sent
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted-foreground uppercase">Confidence</div>
              <div className="text-lg font-bold">{current.combined_confidence ? `${Math.round(current.combined_confidence * 100)}%` : "—"}</div>
              <div className="text-xs text-muted-foreground capitalize mt-1">{current.review_status.replace("_", " ")}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Score Summary — Resume + Interview + Combined */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-4 text-center">
            <div className="text-xs text-muted-foreground uppercase">Resume Score</div>
            <div className="text-3xl font-bold mt-1 text-primary">{l2?.final_score || 0}%</div>
            <div className="text-xs text-muted-foreground mt-1">AI screening</div>
          </CardContent>
        </Card>
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-4 text-center">
            <div className="text-xs text-muted-foreground uppercase">Interview Score</div>
            <div className="text-3xl font-bold mt-1 text-[#8b5cf6]">{l3?.final_exam_score ? `${Math.round(l3.final_exam_score)}%` : "—"}</div>
            <div className="text-xs text-muted-foreground mt-1">{l3?.highest_level_reached ? `Level ${l3.highest_level_reached} reached` : "Not taken"}</div>
          </CardContent>
        </Card>
        <Card className="border-border/60 shadow-card border-t-2 border-t-primary">
          <CardContent className="p-4 text-center">
            <div className="text-xs text-muted-foreground uppercase">Combined Score</div>
            <div className="text-3xl font-bold mt-1">{current.combined_confidence ? `${Math.round(((l2?.final_score || 0) * 0.4 + (l3?.final_exam_score || 0) * 0.6))}%` : "—"}</div>
            <div className="text-xs text-muted-foreground mt-1">40% resume + 60% interview</div>
          </CardContent>
        </Card>
      </div>

      {/* Score Breakdown */}
      {breakdown && (
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-4"><Target className="h-4 w-4 text-primary" />Score Breakdown</h3>
            <div className="grid md:grid-cols-2 gap-x-8 gap-y-3">
              {Object.entries(breakdown).filter(([, v]) => v != null && v > 0).map(([key, val]) => (
                <ScoreBar key={key} label={key.replace("_", " ").replace(/^\w/, c => c.toUpperCase())} value={val!} />
              ))}
            </div>
            {l3?.final_exam_score != null && (
              <div className="mt-4 pt-4 border-t border-border/60">
                <ScoreBar label="Exam score" value={l3.final_exam_score} color="violet" />
                {l3.highest_level_reached && (
                  <div className="mt-2 text-xs text-muted-foreground">Highest level reached: <span className="font-medium">Level {l3.highest_level_reached}</span></div>
                )}
                {l3.level_results && Object.keys(l3.level_results).length > 0 && (
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {Object.entries(l3.level_results).map(([lvl, r]) => (
                      <div key={lvl} className={`rounded-lg border p-2 text-center text-xs ${r.passed ? "border-success/40 bg-success/5" : r.passed === false ? "border-destructive/40 bg-destructive/5" : "border-border"}`}>
                        <div className="font-semibold">{lvl}</div>
                        <div className={`text-lg font-bold ${r.passed ? "text-success" : r.passed === false ? "text-destructive" : "text-muted-foreground"}`}>
                          {r.score != null ? `${Math.round(r.score)}%` : "—"}
                        </div>
                        <div className="text-muted-foreground">{r.passed ? "Pass" : r.passed === false ? "Fail" : "N/A"}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Skills Assessment */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><CheckCircle2 className="h-4 w-4 text-success" />Skills Matched</h3>
            <div className="flex flex-wrap gap-1.5">
              {(l2?.skills_matched || []).length > 0
                ? l2!.skills_matched.map((s) => <span key={s} className="text-xs rounded-md bg-success/10 text-success px-2 py-1">{s}</span>)
                : <span className="text-xs text-muted-foreground">No data</span>
              }
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><XCircle className="h-4 w-4 text-destructive" />Skills Missing</h3>
            <div className="flex flex-wrap gap-1.5">
              {(l2?.skills_missing || []).length > 0
                ? l2!.skills_missing.map((s) => <span key={s} className="text-xs rounded-md bg-destructive/10 text-destructive px-2 py-1">{s}</span>)
                : <span className="text-xs text-muted-foreground">None — full match</span>
              }
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Exam Skill Performance */}
      {l3?.skill_performance_map && Object.keys(l3.skill_performance_map).length > 0 && (
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-4"><Brain className="h-4 w-4 text-primary" />Exam Skill Performance</h3>
            <div className="grid md:grid-cols-2 gap-x-8 gap-y-3">
              {Object.entries(l3.skill_performance_map).map(([skill, score]) => (
                <ScoreBar key={skill} label={skill} value={score} color="violet" />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Strengths & Weaknesses */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><TrendingUp className="h-4 w-4 text-success" />Strengths</h3>
            <ul className="space-y-2">
              {(l2?.strengths || []).map((s) => (
                <li key={s} className="text-sm text-muted-foreground flex gap-2">
                  <span className="text-success mt-0.5">✓</span>{s}
                </li>
              ))}
              {(l2?.strengths || []).length === 0 && <li className="text-xs text-muted-foreground">No data</li>}
            </ul>
          </CardContent>
        </Card>
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><Shield className="h-4 w-4 text-destructive" />Weaknesses & Risks</h3>
            <ul className="space-y-2">
              {(l2?.weaknesses || []).map((s) => (
                <li key={s} className="text-sm text-muted-foreground flex gap-2">
                  <span className="text-destructive mt-0.5">✗</span>{s}
                </li>
              ))}
              {(l2?.weaknesses || []).length === 0 && <li className="text-xs text-muted-foreground">No concerns identified</li>}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* AI Reasoning */}
      {(l2?.ai_reasoning || l3?.ai_evaluation_summary) && (
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><Brain className="h-4 w-4 text-primary" />AI Assessment Summary</h3>
            {l2?.ai_reasoning && (
              <div className="rounded-lg bg-secondary/40 border border-border/60 p-4 text-sm leading-relaxed">
                {l2.ai_reasoning}
              </div>
            )}
            {l3?.ai_evaluation_summary && (
              <div className="mt-3 rounded-lg bg-primary/5 border border-primary/20 p-4 text-sm leading-relaxed">
                <div className="text-xs font-semibold text-primary mb-1">Exam Evaluation</div>
                {l3.ai_evaluation_summary}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Decision Panel */}
      <Card className="border-border/60 shadow-card border-t-4 border-t-primary">
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-4"><Briefcase className="h-4 w-4" />Decision</h3>
          <Label>Reviewer notes (optional)</Label>
          <Textarea className="mt-1.5" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add context for your decision..." />

          <div className="mt-5 flex flex-wrap gap-2">
            <Button size="lg" className="bg-success text-success-foreground hover:opacity-90" onClick={() => doAction("approve")}>
              <CheckCircle2 className="mr-1.5 h-4 w-4" />Approve for Hire
            </Button>
            <Button size="lg" variant="destructive" onClick={() => doAction("reject")}>
              <XCircle className="mr-1.5 h-4 w-4" />Reject
            </Button>
            <Button size="lg" variant="outline" className="border-warning/40 text-warning-foreground bg-warning/10 hover:bg-warning/20" onClick={() => setOverrideOpen(true)}>
              <RefreshCw className="mr-1.5 h-4 w-4" />Override AI
            </Button>
            <Button size="lg" variant="outline" onClick={() => doAction("escalate")}>
              <ArrowUpCircle className="mr-1.5 h-4 w-4" />Escalate
            </Button>
            <Button asChild variant="ghost" className="ml-auto">
              <Link to="/audit/$id" params={{ id: current.candidate_id }}><ScrollText className="mr-1 h-4 w-4" />Audit trail</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function OverrideModal({ open, onOpenChange, current, queryClient }: { open: boolean; onOpenChange: (b: boolean) => void; current: CandidateDossier; queryClient: ReturnType<typeof useQueryClient> }) {
  const [type, setType] = useState("promote");
  const [text, setText] = useState("");

  const mutation = useMutation({
    mutationFn: api.submitReview,
    onSuccess: () => { toast.success("Override applied"); onOpenChange(false); queryClient.invalidateQueries({ queryKey: ["review-queue"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Override AI decision</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Override type</Label>
            <RadioGroup value={type} onValueChange={setType} className="mt-2 grid grid-cols-2 gap-2">
              {[
                { v: "promote", l: "Promote" },
                { v: "demote", l: "Demote" },
                { v: "reject_despite_high_score", l: "Reject despite high" },
                { v: "approve_despite_low_score", l: "Approve despite low" },
              ].map((o) => (
                <label key={o.v} className={`cursor-pointer rounded-md border p-2 text-center text-sm transition-base ${type === o.v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                  <RadioGroupItem value={o.v} className="sr-only" />{o.l}
                </label>
              ))}
            </RadioGroup>
          </div>
          <div>
            <Label>Justification <span className="text-xs text-muted-foreground">({text.length}/20 min)</span></Label>
            <Textarea className="mt-1.5" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Explain why you're overriding..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={text.length < 20} className="bg-gradient-primary shadow-glow hover:opacity-95"
            onClick={() => mutation.mutate({ candidate_id: current.candidate_id, job_id: current.job_id, action: "override", reviewer_role: "hiring_manager", override_type: type, override_justification: text })}>
            Apply override
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
