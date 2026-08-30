import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap, ArrowRight, Monitor, UserCheck, Mail, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageTransition } from "@/components/layout/PageTransition";
import { ScoreBar } from "@/components/shared/Score";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/exams/")({
  head: () => ({ meta: [{ title: "Interviews — Hireo" }] }),
  component: ExamsPage,
});

function ExamsPage() {
  const { data, isLoading } = useQuery({ queryKey: ["interviews"], queryFn: () => api.getInterviews() });

  const interviews = data?.interviews || [];

  return (
    <PageTransition>
      <h1 className="text-3xl font-semibold tracking-tight">Interviews</h1>
      <p className="mt-1 text-muted-foreground">Interview sessions organized by job.</p>

      <Tabs defaultValue="hr" className="mt-8">
        <TabsList>
          <TabsTrigger value="hr" className="gap-1.5"><Monitor className="h-3.5 w-3.5" />HR Monitoring</TabsTrigger>
          <TabsTrigger value="candidate" className="gap-1.5"><UserCheck className="h-3.5 w-3.5" />Candidate Sessions</TabsTrigger>
        </TabsList>

        {/* HR Monitoring — view all interviews per job */}
        <TabsContent value="hr" className="mt-6">
          <p className="text-sm text-muted-foreground mb-4">Monitor interview invitations and webhook status per job.</p>
          {isLoading ? <Skeleton className="h-48" /> : (
            <div className="space-y-6">
              {interviews.length === 0 && <p className="text-sm text-muted-foreground">No interviews created yet.</p>}
              {interviews.map((iv) => (
                <Card key={iv.interview_id} className="border-border/60 shadow-card">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <div className="font-semibold text-lg">{iv.role_title}</div>
                        <div className="text-xs text-muted-foreground">{iv.company_name} · {iv.total_candidates} candidate(s) invited</div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs rounded-md bg-primary/10 text-primary px-2 py-1">{iv.status}</span>
                    </div>
                    {iv.candidates.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No candidates invited yet (waiting for scores &gt; 50%).</p>
                    ) : (
                      <div className="space-y-3">
                        {iv.candidates.map((c) => (
                          <div key={c.candidate_id} className="flex items-center justify-between rounded-lg border border-border/40 p-3">
                            <div className="flex items-center gap-3">
                              <div>
                                <div className="font-medium text-sm">{c.name}</div>
                                <div className="text-xs text-muted-foreground">{c.email}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {c.final_score && <span className="text-xs font-medium text-primary">{c.final_score}%</span>}
                              {c.email_sent ? (
                                <span className="inline-flex items-center gap-1 text-xs rounded-md bg-success/10 text-success px-2 py-0.5">
                                  <Mail className="h-3 w-3" />Email sent
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs rounded-md bg-secondary text-muted-foreground px-2 py-0.5">Pending</span>
                              )}
                              <Button asChild variant="ghost" size="sm">
                                <Link to="/candidates/$id" params={{ id: c.candidate_id }}>View</Link>
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Candidate Sessions — grouped by job */}
        <TabsContent value="candidate" className="mt-6">
          <p className="text-sm text-muted-foreground mb-4">Active interview sessions for candidates to attend.</p>
          {isLoading ? <Skeleton className="h-48" /> : (
            <div className="space-y-8">
              {interviews.map((iv) => {
                const activeCandidates = iv.candidates.filter((c) => c.status === "invited" || c.status === "confirmed");
                if (activeCandidates.length === 0) return null;
                return (
                  <div key={iv.interview_id}>
                    <h3 className="font-semibold text-lg mb-1">{iv.role_title}</h3>
                    <p className="text-xs text-muted-foreground mb-3">{iv.company_name} · {activeCandidates.length} candidate(s)</p>
                    <div className="grid md:grid-cols-2 gap-4">
                      {activeCandidates.map((c) => (
                        <Card key={c.candidate_id} className="border-border/60 shadow-card">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-semibold">{c.name}</div>
                                <div className="text-xs text-muted-foreground">{iv.role_title}</div>
                              </div>
                              <GraduationCap className="h-5 w-5 text-primary" />
                            </div>
                            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                              {c.email_sent && <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="h-3 w-3" />Email sent</span>}
                              {c.final_score && <span>· Score: {c.final_score}%</span>}
                            </div>
                            <div className="mt-5">
                              <Button asChild className="w-full bg-gradient-primary shadow-glow hover:opacity-95">
                                <Link to="/take-exam/$session_id" params={{ session_id: c.session_id || c.candidate_id }}>Start Interview <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                );
              })}
              {interviews.every((iv) => iv.candidates.filter((c) => c.status === "invited" || c.status === "confirmed").length === 0) && (
                <p className="text-sm text-muted-foreground">No scheduled interviews.</p>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </PageTransition>
  );
}
