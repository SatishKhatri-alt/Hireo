import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTransition } from "@/components/layout/PageTransition";
import { toast } from "sonner";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/jobs/$id/edit")({
  head: () => ({ meta: [{ title: "Edit Job — Hireo" }] }),
  component: EditJobPage,
});

function EditJobPage() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: jobs = [], isLoading } = useQuery({ queryKey: ["jobs"], queryFn: api.getJobs });
  const job = jobs.find((j) => j.id === id);

  const [form, setForm] = useState({
    company_name: "", role_title: "", department: "",
    experience_min: 0, experience_max: 5,
    required_skills: [] as string[], preferred_skills: [] as string[],
    raw_job_description: "",
    employment_type: "full_time", work_mode: "remote", location: "",
    salary_min: 0, salary_max: 0, hiring_urgency: "normal",
  });
  const [skillInput, setSkillInput] = useState("");
  const [prefInput, setPrefInput] = useState("");

  useEffect(() => {
    if (job) {
      setForm({
        company_name: job.company_name || "",
        role_title: job.role_title || "",
        department: job.department || "",
        experience_min: job.experience_min ?? 0,
        experience_max: job.experience_max ?? 5,
        required_skills: job.required_skills || [],
        preferred_skills: job.preferred_skills || [],
        raw_job_description: job.raw_job_description || "",
        employment_type: job.employment_type || "full_time",
        work_mode: job.work_mode || "remote",
        location: job.location || "",
        salary_min: job.salary_min ?? 0,
        salary_max: job.salary_max ?? 0,
        hiring_urgency: job.hiring_urgency || "normal",
      });
    }
  }, [job]);

  const mutation = useMutation({
    mutationFn: () => api.updateJob(id, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["job", id] });
      toast.success("Job updated!");
      nav({ to: "/jobs/$id", params: { id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (!job) return <p className="text-muted-foreground p-8">Job not found.</p>;

  const update = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }));

  return (
    <PageTransition>
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to="/jobs/$id" params={{ id }}><ArrowLeft className="mr-1 h-4 w-4" />Back to job</Link>
      </Button>

      <h1 className="text-3xl font-semibold tracking-tight">Edit Job</h1>
      <p className="mt-1 text-muted-foreground mb-6">Update the details for {form.role_title || "this job"}.</p>

      <Card className="border-border/60 shadow-card">
        <CardContent className="p-8 space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div><Label>Company</Label><Input value={form.company_name} onChange={(e) => update({ company_name: e.target.value })} className="mt-1.5" /></div>
            <div><Label>Department</Label><Input value={form.department} onChange={(e) => update({ department: e.target.value })} className="mt-1.5" /></div>
          </div>
          <div><Label>Role title</Label><Input value={form.role_title} onChange={(e) => update({ role_title: e.target.value })} className="mt-1.5" /></div>
          <div>
            <Label>Experience range — {form.experience_min}–{form.experience_max} years</Label>
            <div className="mt-3 px-1"><Slider min={0} max={15} step={1} value={[form.experience_min, form.experience_max]} onValueChange={([a, b]) => update({ experience_min: a, experience_max: b })} /></div>
          </div>
          <div>
            <Label>Required skills</Label>
            <div className="mt-1.5 flex flex-wrap gap-1.5 mb-2">
              {form.required_skills.map((s) => (
                <Badge key={s} variant="secondary" className="cursor-pointer hover:bg-destructive/10" onClick={() => update({ required_skills: form.required_skills.filter((x) => x !== s) })}>{s} ×</Badge>
              ))}
            </div>
            <Input value={skillInput} onChange={(e) => setSkillInput(e.target.value)} placeholder="Type and press Enter"
              onKeyDown={(e) => { if (e.key === "Enter" && skillInput.trim()) { e.preventDefault(); update({ required_skills: [...form.required_skills, skillInput.trim()] }); setSkillInput(""); } }} />
          </div>
          <div>
            <Label>Preferred skills</Label>
            <div className="mt-1.5 flex flex-wrap gap-1.5 mb-2">
              {form.preferred_skills.map((s) => (
                <Badge key={s} variant="secondary" className="cursor-pointer hover:bg-destructive/10" onClick={() => update({ preferred_skills: form.preferred_skills.filter((x) => x !== s) })}>{s} ×</Badge>
              ))}
            </div>
            <Input value={prefInput} onChange={(e) => setPrefInput(e.target.value)} placeholder="Optional"
              onKeyDown={(e) => { if (e.key === "Enter" && prefInput.trim()) { e.preventDefault(); update({ preferred_skills: [...form.preferred_skills, prefInput.trim()] }); setPrefInput(""); } }} />
          </div>
          <div>
            <Label>Job description</Label>
            <Textarea value={form.raw_job_description} onChange={(e) => update({ raw_job_description: e.target.value })} rows={5} className="mt-1.5" />
          </div>
          <div>
            <Label>Employment type</Label>
            <RadioGroup value={form.employment_type} onValueChange={(v) => update({ employment_type: v })} className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
              {[{v:"full_time",l:"Full-time"},{v:"part_time",l:"Part-time"},{v:"contract",l:"Contract"},{v:"internship",l:"Internship"}].map(({v,l}) => (
                <label key={v} className={`cursor-pointer rounded-lg border p-3 text-center text-sm transition-base ${form.employment_type === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                  <RadioGroupItem value={v} className="sr-only" />{l}
                </label>
              ))}
            </RadioGroup>
          </div>
          <div>
            <Label>Work mode</Label>
            <RadioGroup value={form.work_mode} onValueChange={(v) => update({ work_mode: v })} className="mt-2 grid grid-cols-3 gap-2">
              {[{l:"Remote",v:"remote"},{l:"On-site",v:"on_site"},{l:"Hybrid",v:"hybrid"}].map(({l,v}) => (
                <label key={v} className={`cursor-pointer rounded-lg border p-3 text-center text-sm transition-base ${form.work_mode === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                  <RadioGroupItem value={v} className="sr-only" />{l}
                </label>
              ))}
            </RadioGroup>
          </div>
          {form.work_mode !== "remote" && (
            <div><Label>Location</Label><Input value={form.location} onChange={(e) => update({ location: e.target.value })} className="mt-1.5" /></div>
          )}
          <div>
            <Label>Salary range — ${Math.round(form.salary_min / 1000)}k – ${Math.round(form.salary_max / 1000)}k</Label>
            <div className="mt-3 px-1"><Slider min={40000} max={400000} step={5000} value={[form.salary_min, form.salary_max]} onValueChange={([a, b]) => update({ salary_min: a, salary_max: b })} /></div>
          </div>
          <div>
            <Label>Hiring urgency</Label>
            <RadioGroup value={form.hiring_urgency} onValueChange={(v) => update({ hiring_urgency: v })} className="mt-2 grid grid-cols-3 gap-2">
              {[{v:"normal",l:"Normal"},{v:"urgent",l:"Urgent"},{v:"critical",l:"Critical"}].map(({v,l}) => (
                <label key={v} className={`cursor-pointer rounded-lg border p-3 text-center text-sm transition-base ${form.hiring_urgency === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                  <RadioGroupItem value={v} className="sr-only" />{l}
                </label>
              ))}
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 flex justify-end">
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="bg-gradient-primary shadow-glow hover:opacity-95">
          {mutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : <><Save className="mr-2 h-4 w-4" />Save Changes</>}
        </Button>
      </div>
    </PageTransition>
  );
}
