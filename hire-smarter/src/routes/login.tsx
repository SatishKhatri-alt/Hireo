import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Sparkles, Github, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { useState } from "react";
import { authApi } from "@/lib/api";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Log in — Hireo" }, { name: "description", content: "Log in to your Hireo workspace." }] }),
  component: LoginPage,
});

// ── Dev credentials hint (visible during testing — remove in prod) ──
const DEV_EMAIL    = "maya@hireo.app";
const DEV_PASSWORD = "hireo1234";

function LoginPage() {
  const nav = useNavigate();
  const [email,     setEmail]     = useState(DEV_EMAIL);
  const [password,  setPassword]  = useState(DEV_PASSWORD);
  const [showPass,  setShowPass]  = useState(false);
  const [loading,   setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.login(email, password);
      toast.success("Welcome back!");
      nav({ to: "/dashboard" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Login failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left panel */}
      <div className="hidden lg:flex relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-primary" />
        <div className="absolute inset-0 bg-gradient-hero opacity-60" />
        <div className="relative z-10 p-12 flex flex-col justify-between text-primary-foreground">
          <Link to="/" className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            <span className="font-semibold tracking-tight">Hireo</span>
          </Link>
          <div>
            <h2 className="text-4xl font-semibold leading-tight">Hire smarter, with reasoning you can trust.</h2>
            <p className="mt-3 text-primary-foreground/80">Every score. Every decision. Fully explained.</p>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md border-border/60 shadow-elevated">
          <CardContent className="p-8">
            <Link to="/" className="lg:hidden mb-6 inline-flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span className="font-semibold">Hireo</span>
            </Link>

            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">Log in to your workspace</p>

            {/* ── DEV HINT BOX — remove before production ── */}
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400">
              <span className="font-semibold">Test credentials</span> — Email: <code className="font-mono">{DEV_EMAIL}</code> · Password: <code className="font-mono">{DEV_PASSWORD}</code>
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5"
                  required
                  disabled={loading}
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <a className="text-xs text-primary hover:underline" href="#">Forgot password?</a>
                </div>
                <div className="relative mt-1.5">
                  <Input
                    id="password"
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    required
                    disabled={loading}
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

              <Button
                type="submit"
                className="w-full bg-gradient-primary shadow-glow hover:opacity-95"
                disabled={loading}
              >
                {loading ? "Logging in…" : <><span>Log in</span><ArrowRight className="ml-1 h-4 w-4" /></>}
              </Button>
            </form>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" type="button" onClick={() => toast.info("Google OAuth coming soon")}>
                <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.1A6.78 6.78 0 0 1 5.5 12c0-.74.13-1.45.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.47 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.46 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
                Google
              </Button>
              <Button variant="outline" type="button" onClick={() => toast.info("GitHub OAuth coming soon")}>
                <Github className="h-4 w-4 mr-2" />GitHub
              </Button>
            </div>
            <p className="mt-6 text-sm text-muted-foreground text-center">
              No account? <Link to="/register" className="text-primary font-medium hover:underline">Sign up</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
