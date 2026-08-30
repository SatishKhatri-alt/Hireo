import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Sparkles, ArrowRight, Github, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { useState } from "react";
import { authApi } from "@/lib/api";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Sign up — Hireo" }, { name: "description", content: "Create your Hireo workspace." }] }),
  component: RegisterPage,
});

const roles = [
  { id: "hr_reviewer",        title: "HR Reviewer",       desc: "Screen and shortlist candidates" },
  { id: "technical_reviewer", title: "Technical Reviewer", desc: "Evaluate skill and exam performance" },
  { id: "hiring_manager",     title: "Hiring Manager",     desc: "Make final hiring decisions" },
];

function RegisterPage() {
  const nav = useNavigate();
  const [role,      setRole]      = useState("hiring_manager");
  const [showPass,  setShowPass]  = useState(false);
  const [loading,   setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await authApi.register({
        full_name: fd.get("name") as string,
        company:   fd.get("company") as string || undefined,
        email:     fd.get("email") as string,
        password:  fd.get("password") as string,
        role,
      });
      toast.success("Workspace created!");
      nav({ to: "/dashboard" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background relative">
      <div className="absolute inset-0 bg-gradient-hero pointer-events-none" />
      <Card className="relative w-full max-w-xl border-border/60 shadow-elevated">
        <CardContent className="p-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="font-semibold">Hireo</span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">Create your workspace</h1>
          <p className="mt-1 text-sm text-muted-foreground">Free for the first 30 days. No credit card required.</p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input id="name" name="name" className="mt-1.5" required disabled={loading} />
              </div>
              <div>
                <Label htmlFor="company">Company</Label>
                <Input id="company" name="company" className="mt-1.5" disabled={loading} />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Work email</Label>
              <Input id="email" name="email" type="email" className="mt-1.5" required disabled={loading} />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative mt-1.5">
                <Input
                  id="password"
                  name="password"
                  type={showPass ? "text" : "password"}
                  className="pr-10"
                  required
                  minLength={8}
                  disabled={loading}
                  placeholder="Min. 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <Label>Your role</Label>
              <RadioGroup value={role} onValueChange={setRole} className="mt-2 grid grid-cols-3 gap-2">
                {roles.map((r) => (
                  <label key={r.id} htmlFor={r.id}
                    className={`cursor-pointer rounded-lg border p-3 text-left transition-base ${role === r.id ? "border-primary bg-primary/5 shadow-card" : "border-border hover:border-primary/40"}`}>
                    <RadioGroupItem id={r.id} value={r.id} className="sr-only" />
                    <div className="text-sm font-medium">{r.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{r.desc}</div>
                  </label>
                ))}
              </RadioGroup>
            </div>

            <Button
              type="submit"
              className="w-full bg-gradient-primary shadow-glow hover:opacity-95"
              disabled={loading}
            >
              {loading ? "Creating workspace…" : <><span>Create workspace</span><ArrowRight className="ml-1 h-4 w-4" /></>}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" type="button" onClick={() => toast.info("Google OAuth coming soon")}>Google</Button>
            <Button variant="outline" type="button" onClick={() => toast.info("GitHub OAuth coming soon")}>
              <Github className="h-4 w-4 mr-2" />GitHub
            </Button>
          </div>
          <p className="mt-6 text-sm text-muted-foreground text-center">
            Already on Hireo? <Link to="/login" className="text-primary font-medium hover:underline">Log in</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
