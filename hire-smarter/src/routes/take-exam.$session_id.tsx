import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Sparkles, Clock, ChevronLeft, ChevronRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { api, type ExamQuestion, type LevelResult } from "@/lib/api";

export const Route = createFileRoute("/take-exam/$session_id")({
  head: () => ({ meta: [{ title: "Take exam — Hireo" }] }),
  component: TakeExam,
});

function TakeExam() {
  const { session_id } = Route.useParams();
  const [started, setStarted] = useState(false);
  const [level, setLevel] = useState(1);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [i, setI] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<LevelResult | null>(null);
  const [secs, setSecs] = useState(45 * 60);

  // Fetch questions for current level
  const { data: levelData, isLoading, refetch } = useQuery({
    queryKey: ["exam-questions", session_id, level],
    queryFn: () => api.getExamQuestions(session_id, level),
    enabled: started,
  });

  const questions = levelData?.questions || [];

  // Start exam (for sessions that haven't started yet)
  const startMutation = useMutation({
    mutationFn: async () => {
      await api.beginExam(session_id);
      setStarted(true);
    },
    onError: (e: Error) => {
      if (e.message.includes("already")) setStarted(true);
      else toast.error(e.message);
    },
  });

  // Submit level
  const submitMutation = useMutation({
    mutationFn: async () => {
      const answerPayload = questions.map((q, idx) => ({
        question_id: q.question_id,
        response: answers[idx] || "",
      }));
      return api.submitExamLevel(session_id, level, answerPayload);
    },
    onSuccess: (data) => {
      setResult(data);
      if (data.can_proceed) {
        toast.success(`Level ${level} passed! Score: ${Math.round(data.score)}%`);
      } else {
        toast.info(data.message);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => setSecs((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [started]);

  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");

  // Not started yet — show start screen
  if (!started) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <Card className="max-w-lg w-full border-border/60 shadow-elevated text-center">
          <CardContent className="p-10">
            <Sparkles className="h-10 w-10 text-primary mx-auto" />
            <h1 className="mt-4 text-2xl font-semibold">Ready to begin your exam?</h1>
            <p className="mt-2 text-muted-foreground text-sm">This exam has 5 levels. You must pass each level to proceed to the next.</p>
            <Button className="mt-6 bg-gradient-primary shadow-glow hover:opacity-95" disabled={startMutation.isPending} onClick={() => startMutation.mutate()}>
              {startMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Start Exam
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show result after submission
  if (result) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <Card className="max-w-lg w-full border-border/60 shadow-elevated text-center">
          <CardContent className="p-10">
            <div className={`mx-auto h-16 w-16 rounded-2xl flex items-center justify-center shadow-glow ${result.passed ? "bg-gradient-primary" : "bg-destructive"}`}>
              <CheckCircle2 className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="mt-6 text-2xl font-semibold tracking-tight">Level {level} {result.passed ? "Complete" : "Not Passed"}</h1>
            <p className="mt-2 text-muted-foreground">Score: <b className="text-foreground">{Math.round(result.score)}%</b> (Required: {result.cutoff}%)</p>
            {result.can_proceed ? (
              <Button className="mt-8 bg-gradient-primary shadow-glow hover:opacity-95" onClick={() => {
                setLevel(level + 1);
                setAnswers({});
                setI(0);
                setResult(null);
                setSecs(45 * 60);
              }}>
                Continue to Level {level + 1} →
              </Button>
            ) : (
              <Button asChild className="mt-8 bg-gradient-primary shadow-glow hover:opacity-95">
                <Link to="/dashboard">Back to Dashboard</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Loading questions
  if (isLoading || questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const q = questions[i];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /><span className="font-semibold">Hireo Exam</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted-foreground font-medium">Level {level}</span>
            <div className="flex items-center gap-2 rounded-md bg-secondary px-3 py-1.5 text-sm tabular-nums">
              <Clock className="h-4 w-4 text-muted-foreground" /> {mm}:{ss}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10 grid lg:grid-cols-[200px_1fr] gap-8">
        <aside>
          <div className="text-xs text-muted-foreground mb-3">Level {level} · {Object.keys(answers).length}/{questions.length} answered</div>
          <div className="grid grid-cols-5 lg:grid-cols-3 gap-2">
            {questions.map((_, idx) => (
              <button key={idx} onClick={() => setI(idx)}
                className={`h-10 rounded-md text-sm font-medium transition-base ${
                  idx === i ? "bg-gradient-primary text-primary-foreground shadow-glow" :
                  answers[idx] ? "bg-success/15 text-success border border-success/30" :
                  "bg-secondary text-muted-foreground hover:bg-accent"
                }`}>{idx + 1}</button>
            ))}
          </div>
        </aside>

        <main>
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-8">
              <div className="text-xs text-muted-foreground">Question {i + 1} of {questions.length}</div>
              <h2 className="mt-2 text-xl font-semibold">{q.question_text}</h2>

              <div className="mt-6">
                {q.question_type === "mcq" && q.options && (
                  <RadioGroup value={answers[i] ?? ""} onValueChange={(v) => setAnswers((a) => ({ ...a, [i]: v }))} className="space-y-2">
                    {q.options.map((o, oi) => {
                      const label = String.fromCharCode(65 + oi);
                      return (
                        <label key={o} className={`flex items-center gap-3 cursor-pointer rounded-lg border p-3 transition-base ${answers[i] === o ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                          <RadioGroupItem value={o} />
                          <span className="text-xs font-semibold text-muted-foreground w-5">{label}</span>
                          <span className="text-sm">{o}</span>
                        </label>
                      );
                    })}
                  </RadioGroup>
                )}
                {(q.question_type === "short_answer" || q.question_type === "open_ended") && (
                  <Textarea rows={5} value={answers[i] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))} placeholder="Your answer…" />
                )}
                {q.question_type === "coding" && (
                  <Textarea rows={10} className="font-mono text-xs" value={answers[i] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))} placeholder="Write your code here..." />
                )}
                {(q.question_type === "scenario" || q.question_type === "system_design" || q.question_type === "simulation") && (
                  <Textarea rows={8} value={answers[i] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))} placeholder="Describe your approach…" />
                )}
              </div>

              <div className="mt-8 flex items-center justify-between">
                <Button variant="outline" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>
                  <ChevronLeft className="mr-1 h-4 w-4" />Previous
                </Button>
                {i < questions.length - 1 ? (
                  <Button onClick={() => setI((x) => x + 1)} className="bg-gradient-primary shadow-glow hover:opacity-95">
                    Next <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={() => setConfirm(true)} className="bg-gradient-primary shadow-glow hover:opacity-95">
                    Submit Level
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader><DialogTitle>Submit Level {level}?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            You've answered {Object.keys(answers).length} of {questions.length} questions. You won't be able to change answers after submitting.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Keep editing</Button>
            <Button className="bg-gradient-primary shadow-glow hover:opacity-95" disabled={submitMutation.isPending}
              onClick={() => { setConfirm(false); submitMutation.mutate(); }}>
              {submitMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}Submit level
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
