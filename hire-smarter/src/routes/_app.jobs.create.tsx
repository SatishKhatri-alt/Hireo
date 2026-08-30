import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight, ChevronLeft, Linkedin, Twitter, MessageCircle, Sparkles, MapPin, Wifi, Building2, Facebook, Instagram, Send, Globe, Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { PageTransition } from "@/components/layout/PageTransition";
import { toast } from "sonner";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_app/jobs/create")({
  head: () => ({ meta: [{ title: "Create Job — Hireo" }] }),
  component: CreateJobPage,
});

const STEPS = ["Job details", "Distribution", "Preview & edit", "Publish"];

function CreateJobPage() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState("");
  const [preview, setPreview] = useState<{ platform: string; content: string; image_url: string }[]>([]);
  const [data, setData] = useState({
    company: "Hireo Labs", role: "", department: "Engineering",
    expMin: 3, expMax: 7,
    required: ["Python", "PyTorch"] as string[],
    preferred: [] as string[],
    description: "",
    employment: "full_time", workMode: "remote", location: "",
    salaryMin: 100, salaryMax: 180,
    urgency: "normal",
    platforms: { linkedin: false, discord: false, twitter: false, facebook: true, instagram: false, reddit: false, telegram: false } as Record<string, boolean>,
    tone: "professional", includeSalary: true,
  });

  const update = (p: Partial<typeof data>) => setData((d) => ({ ...d, ...p }));

  const handleCreateAndPreview = async () => {
    // Validate required fields
    if (data.role.trim().length < 2) { toast.error("Role title is required (at least 2 characters)"); return; }
    if (data.description.length < 50 && !data.description) { toast.error("Job description is required"); return; }
    const selectedPlatforms = Object.entries(data.platforms).filter(([, v]) => v).map(([k]) => k);
    if (selectedPlatforms.length === 0) { toast.error("Select at least one platform"); return; }

    setLoading(true);
    try {
      const res = await api.createJob({
        company_name: data.company,
        role_title: data.role,
        department: data.department,
        experience_min: data.expMin,
        experience_max: data.expMax,
        required_skills: data.required,
        preferred_skills: data.preferred,
        job_description: data.description || "Building the next generation of AI-powered tools.",
        employment_type: data.employment,
        work_mode: data.workMode,
        location: data.location || null,
        salary_min: data.salaryMin * 1000,
        salary_max: data.salaryMax * 1000,
        hiring_urgency: data.urgency,
        posting_config: { platforms: selectedPlatforms, platform_settings: {} },
      });
      setJobId(res.request_id);

      // Step 2: Generate preview (AI content + images)
      const previewRes = await fetch(`/api/hiring-request/${res.request_id}/preview`, { method: "POST" });
      if (!previewRes.ok) throw new Error(await previewRes.text());
      const previewData = await previewRes.json();
      setPreview(previewData.platforms || []);
      setStep(2);
      toast.success("AI generated posts for all platforms!");
    } catch (e: any) {
      toast.error(e.message || "Failed to generate preview");
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hiring-request/${jobId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platforms: preview }),
      });
      if (!res.ok) throw new Error(await res.text());
      toast.success("Published to all platforms!");
      setDone(true);
    } catch (e: any) {
      toast.error(e.message || "Publish failed");
    } finally {
      setLoading(false);
    }
  };

  if (done) return <SuccessScreen role={data.role || "your role"} onView={() => nav({ to: "/dashboard" })} />;

  return (
    <PageTransition>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Create a job</h1>
          <p className="mt-1 text-muted-foreground">Post and distribute in minutes.</p>
        </div>
        <Button asChild variant="ghost"><Link to="/jobs">Cancel</Link></Button>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-3 mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-base ${
              i < step ? "bg-success text-success-foreground" :
              i === step ? "bg-gradient-primary text-primary-foreground shadow-glow" :
              "bg-secondary text-muted-foreground"
            }`}>
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={`text-sm hidden md:inline ${i === step ? "font-medium" : "text-muted-foreground"}`}>{s}</span>
            {i < STEPS.length - 1 && <div className={`flex-1 h-px ${i < step ? "bg-success" : "bg-border"}`} />}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-8">
              {step === 0 && <StepDetails data={data} update={update} />}
              {step === 1 && <StepDistribution data={data} update={update} />}
              {step === 2 && <StepPreview preview={preview} setPreview={setPreview} />}
              {step === 3 && <StepReview data={data} preview={preview} />}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex justify-between">
        <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || loading}>
          <ChevronLeft className="mr-1 h-4 w-4" />Back
        </Button>
        {step === 0 && (
          <Button onClick={() => setStep(1)} className="bg-gradient-primary shadow-glow hover:opacity-95">
            Continue<ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        )}
        {step === 1 && (
          <Button onClick={handleCreateAndPreview} disabled={loading} className="bg-gradient-primary shadow-glow hover:opacity-95">
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</> : <>Generate Posts<Sparkles className="ml-2 h-4 w-4" /></>}
          </Button>
        )}
        {step === 2 && (
          <Button onClick={() => setStep(3)} className="bg-gradient-primary shadow-glow hover:opacity-95">
            Review & Publish<ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        )}
        {step === 3 && (
          <Button onClick={handlePublish} disabled={loading} className="bg-gradient-primary shadow-glow hover:opacity-95">
            {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Publishing...</> : <>Publish to All Platforms<Send className="ml-2 h-4 w-4" /></>}
          </Button>
        )}
      </div>
    </PageTransition>
  );
}

// ─── Step Components ─────────────────────────────────────────

function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState("");
  return (
    <div className="rounded-lg border border-input bg-card p-2 focus-within:ring-2 focus-within:ring-ring/40 transition-base">
      <div className="flex flex-wrap gap-1.5">
        {value.map((t) => (
          <Badge key={t} variant="secondary" className="cursor-pointer hover:bg-destructive/10 hover:text-destructive" onClick={() => onChange(value.filter((v) => v !== t))}>
            {t} x
          </Badge>
        ))}
        <input value={text} placeholder={value.length ? "" : placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && text.trim()) { e.preventDefault(); onChange([...value, text.trim()]); setText(""); }
            if (e.key === "Backspace" && !text) onChange(value.slice(0, -1));
          }}
          className="flex-1 min-w-32 bg-transparent outline-none text-sm px-1" />
      </div>
    </div>
  );
}

function StepDetails({ data, update }: { data: any; update: (p: any) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <div><Label>Company</Label><Input value={data.company} onChange={(e) => update({ company: e.target.value })} className="mt-1.5" /></div>
        <div><Label>Department</Label><Input value={data.department} onChange={(e) => update({ department: e.target.value })} className="mt-1.5" /></div>
      </div>
      <div><Label>Role title</Label><Input placeholder="e.g. Senior AI Engineer" value={data.role} onChange={(e) => update({ role: e.target.value })} className="mt-1.5" /></div>
      <div>
        <Label>Experience range — <span className="text-muted-foreground font-normal">{data.expMin}–{data.expMax} years</span></Label>
        <div className="mt-3 px-1"><Slider min={0} max={15} step={1} value={[data.expMin, data.expMax]} onValueChange={([a, b]) => update({ expMin: a, expMax: b })} /></div>
      </div>
      <div><Label>Required skills</Label><div className="mt-1.5"><TagInput value={data.required} onChange={(v) => update({ required: v })} placeholder="Type and press Enter" /></div></div>
      <div><Label>Preferred skills</Label><div className="mt-1.5"><TagInput value={data.preferred} onChange={(v) => update({ preferred: v })} placeholder="Optional" /></div></div>
      <div>
        <Label>Job description <span className="text-muted-foreground font-normal">({data.description.length} chars)</span></Label>
        <Textarea value={data.description} onChange={(e) => update({ description: e.target.value })} rows={5} className="mt-1.5" placeholder="What will this person do?" />
      </div>
      <div>
        <Label>Employment type</Label>
        <RadioGroup value={data.employment} onValueChange={(v) => update({ employment: v })} className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
          {[{v:"full_time",l:"Full-time"},{v:"part_time",l:"Part-time"},{v:"contract",l:"Contract"},{v:"internship",l:"Internship"}].map(({v,l}) => (
            <label key={v} className={`cursor-pointer rounded-lg border p-3 text-center text-sm transition-base ${data.employment === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
              <RadioGroupItem value={v} className="sr-only" />{l}
            </label>
          ))}
        </RadioGroup>
      </div>
      <div>
        <Label>Work mode</Label>
        <RadioGroup value={data.workMode} onValueChange={(v) => update({ workMode: v })} className="mt-2 grid grid-cols-3 gap-2">
          {[{l:"Remote",v:"remote",I:Wifi},{l:"On-site",v:"on_site",I:Building2},{l:"Hybrid",v:"hybrid",I:MapPin}].map(({l,v,I}) => (
            <label key={v} className={`cursor-pointer rounded-lg border p-3 flex items-center gap-2 transition-base ${data.workMode === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
              <RadioGroupItem value={v} className="sr-only" /><I className="h-4 w-4" /><span className="text-sm">{l}</span>
            </label>
          ))}
        </RadioGroup>
      </div>
      {data.workMode !== "remote" && (
        <div><Label>Location</Label><Input placeholder="City, Country" value={data.location} onChange={(e) => update({ location: e.target.value })} className="mt-1.5" /></div>
      )}
      <div>
        <Label>Salary range — <span className="text-muted-foreground font-normal">${data.salaryMin}k – ${data.salaryMax}k</span></Label>
        <div className="mt-3 px-1"><Slider min={40} max={400} step={5} value={[data.salaryMin, data.salaryMax]} onValueChange={([a, b]) => update({ salaryMin: a, salaryMax: b })} /></div>
      </div>
      <div>
        <Label>Hiring urgency</Label>
        <RadioGroup value={data.urgency} onValueChange={(v) => update({ urgency: v })} className="mt-2 grid grid-cols-3 gap-2">
          {[{v:"normal",l:"Normal"},{v:"urgent",l:"Urgent"},{v:"critical",l:"Critical"}].map(({v,l}) => (
            <label key={v} className={`cursor-pointer rounded-lg border p-3 text-center text-sm transition-base ${data.urgency === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
              <RadioGroupItem value={v} className="sr-only" />{l}
            </label>
          ))}
        </RadioGroup>
      </div>
    </div>
  );
}

function StepDistribution({ data, update }: { data: any; update: (p: any) => void }) {
  const platforms = [
    { key: "linkedin", icon: Linkedin, color: "text-[#0a66c2]", label: "LinkedIn" },
    { key: "discord", icon: MessageCircle, color: "text-[#5865f2]", label: "Discord" },
    { key: "twitter", icon: Twitter, color: "text-foreground", label: "Twitter/X" },
    { key: "facebook", icon: Facebook, color: "text-[#1877f2]", label: "Facebook" },
    { key: "instagram", icon: Instagram, color: "text-[#e1306c]", label: "Instagram" },
    { key: "reddit", icon: Globe, color: "text-[#ff4500]", label: "Reddit" },
    { key: "telegram", icon: Send, color: "text-[#0088cc]", label: "Telegram" },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold">Choose distribution channels</h3>
        <p className="text-sm text-muted-foreground mt-1">AI will generate optimized posts for each platform.</p>
      </div>
      <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-3">
        {platforms.map(({ key, icon: Icon, color, label }) => {
          const on = data.platforms[key];
          return (
            <button key={key} type="button"
              onClick={() => update({ platforms: { ...data.platforms, [key]: !on } })}
              className={`text-left rounded-xl border p-4 transition-base ${on ? "border-primary bg-primary/5 shadow-card" : "border-border hover:border-primary/40"}`}>
              <div className="flex items-center justify-between">
                <Icon className={`h-5 w-5 ${color}`} />
                <Switch checked={on} onCheckedChange={() => update({ platforms: { ...data.platforms, [key]: !on } })} />
              </div>
              <div className="mt-3 font-medium text-sm">{label}</div>
            </button>
          );
        })}
      </div>
      <Card className="border-border/60 bg-secondary/30">
        <CardContent className="p-5 space-y-4">
          <div className="font-medium text-sm">Post settings</div>
          <div>
            <Label className="text-xs">Tone</Label>
            <RadioGroup value={data.tone} onValueChange={(v) => update({ tone: v })} className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
              {["professional", "casual", "technical", "creative"].map((t) => (
                <label key={t} className={`cursor-pointer rounded-md border p-2 text-center text-xs capitalize transition-base ${data.tone === t ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                  <RadioGroupItem value={t} className="sr-only" />{t}
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-xs">Include salary range in posts</Label>
            <Switch checked={data.includeSalary} onCheckedChange={(v) => update({ includeSalary: v })} />
          </div>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">Selected: {Object.entries(data.platforms).filter(([,v]) => v).length} platforms. Click "Generate Posts" to create AI-optimized content with images.</p>
    </div>
  );
}

function StepPreview({ preview, setPreview }: { preview: { platform: string; content: string; image_url: string }[]; setPreview: (p: any) => void }) {
  const [editing, setEditing] = useState<string | null>(null);

  const updateContent = (platform: string, content: string) => {
    setPreview(preview.map(p => p.platform === platform ? { ...p, content } : p));
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold">Preview & Edit</h3>
        <p className="text-sm text-muted-foreground mt-1">Review AI-generated posts. Click edit to modify before publishing.</p>
      </div>
      <div className="space-y-4">
        {preview.map((p) => (
          <Card key={p.platform} className="border-border/60">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="font-medium capitalize">{p.platform}</span>
                <Button size="sm" variant="ghost" onClick={() => setEditing(editing === p.platform ? null : p.platform)}>
                  <Pencil className="h-3.5 w-3.5 mr-1" />{editing === p.platform ? "Done" : "Edit"}
                </Button>
              </div>
              {p.image_url && (
                <img src={p.image_url} alt={`${p.platform} banner`} className="w-full h-32 object-cover rounded-lg mb-3 bg-secondary" />
              )}
              {editing === p.platform ? (
                <Textarea value={p.content} onChange={(e) => updateContent(p.platform, e.target.value)} rows={6} className="text-sm" />
              ) : (
                <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{p.content}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function StepReview({ data, preview }: { data: any; preview: any[] }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Ready to publish</h3>
      <p className="text-sm text-muted-foreground">Your posts will be sent to {preview.length} platforms via n8n automation.</p>
      <div className="grid md:grid-cols-2 gap-3">
        {preview.map((p) => (
          <Card key={p.platform} className="border-border/60">
            <CardContent className="p-4">
              <div className="font-medium capitalize text-sm">{p.platform}</div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-3">{p.content}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="rounded-lg bg-secondary/40 border border-border/60 p-4 text-sm">
        <div className="font-medium mb-2">Summary</div>
        <div className="text-muted-foreground space-y-1">
          <div>Role: <b className="text-foreground">{data.role}</b></div>
          <div>Company: {data.company}</div>
          <div>Platforms: {preview.map(p => p.platform).join(", ")}</div>
        </div>
      </div>
    </div>
  );
}

function SuccessScreen({ role, onView }: { role: string; onView: () => void }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
          <Check className="h-8 w-8 text-primary-foreground" />
        </div>
        <h2 className="mt-6 text-3xl font-semibold tracking-tight">Your job is live!</h2>
        <p className="mt-2 text-muted-foreground">{role} has been distributed across your selected channels.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button variant="outline" onClick={onView}>Go to dashboard</Button>
          <Button asChild className="bg-gradient-primary shadow-glow hover:opacity-95"><Link to="/jobs">View all jobs</Link></Button>
        </div>
      </motion.div>
    </div>
  );
}
