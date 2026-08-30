import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Sparkles, ArrowRight, Search, Brain, ScanEye, ShieldCheck, AlertTriangle, RefreshCw,
  Layers, FileSearch, GraduationCap, ClipboardCheck, Github, Twitter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { useRef } from "react";

import { HeroCanvas }    from "@/components/landing/HeroCanvas";
import { TiltCard }      from "@/components/landing/TiltCard";
import { AnimatedStat }  from "@/components/landing/AnimatedStat";

// ─── Route ────────────────────────────────────────────────────────────────────
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hireo — Hire Smarter with AI Intelligence" },
      { name: "description", content: "Semantic matching, adaptive exams, and explainable decisions for modern hiring teams." },
      { property: "og:title",       content: "Hireo — Hire Smarter with AI Intelligence" },
      { property: "og:description", content: "Semantic matching, adaptive exams, and explainable decisions for modern hiring teams." },
    ],
  }),
  component: Landing,
});

// ─── Data ─────────────────────────────────────────────────────────────────────
const features = [
  { icon: Search,        title: "Semantic Matching",  desc: "Beyond keywords. Understands skills, projects, and intent." },
  { icon: Brain,         title: "Adaptive Exams",     desc: "5-level evaluations that scale with candidate skill." },
  { icon: ScanEye,       title: "Explainable AI",     desc: "Every score and recommendation comes with reasoning." },
  { icon: ShieldCheck,   title: "Human Control",      desc: "Approve, reject, override — with full audit trails." },
  { icon: AlertTriangle, title: "Bias Detection",     desc: "Catch red flags and bias signals before they ship." },
  { icon: RefreshCw,     title: "Self-Improving",     desc: "Learns from your decisions to sharpen recommendations." },
];

const steps = [
  { icon: Layers,          title: "Create Job",          desc: "Distribute to LinkedIn, Discord & X" },
  { icon: FileSearch,      title: "Smart Screening",     desc: "AI scores every applicant" },
  { icon: GraduationCap,   title: "Adaptive Exams",      desc: "Validate real skill, level by level" },
  { icon: ClipboardCheck,  title: "Confident Decisions", desc: "Review with full dossiers" },
];

const stats = [
  { value: "10x", label: "faster screening" },
  { value: "87%", label: "prediction accuracy" },
  { value: "0",   label: "black-box decisions" },
];

// ─── Motion tokens (from motion spec) ─────────────────────────────────────────
const ease = [0.16, 1, 0.3, 1] as const;

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 16 },
  animate:    { opacity: 1, y: 0  },
  transition: { duration: 0.55, delay, ease },
});

const fadeUpView = (delay = 0) => ({
  initial:    { opacity: 0, y: 20 },
  whileInView:{ opacity: 1, y: 0  },
  viewport:   { once: true, margin: "-60px" },
  transition: { duration: 0.5, delay, ease },
});

// ─── Component ────────────────────────────────────────────────────────────────
function Landing() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  // Parallax: hero content drifts up slightly as user scrolls
  const heroY   = useTransform(scrollYProgress, [0, 1], ["0%",  "18%"]);
  const heroOpa = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">

      {/* ── Nav ──────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur">
        <div className="mx-auto max-w-7xl flex h-16 items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2">
            <motion.div
              whileHover={{ rotate: 20, scale: 1.15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary shadow-glow"
            >
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </motion.div>
            <span className="font-semibold tracking-tight text-lg">Hireo</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            {["How it works", "Features", "Why Hireo"].map((label, i) => (
              <motion.a
                key={label}
                href={["#how", "#features", "#stats"][i]}
                className="hover:text-foreground transition-colors"
                whileHover={{ y: -1 }}
                transition={{ duration: 0.15 }}
              >
                {label}
              </motion.a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost"><Link to="/login">Log in</Link></Button>
            <Button asChild className="bg-gradient-primary shadow-glow hover:opacity-95">
              <Link to="/register">Get started <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section ref={heroRef} className="relative overflow-hidden" style={{ minHeight: "88vh" }}>
        {/* Three.js canvas fills the whole section */}
        <div className="absolute inset-0 z-0">
          <HeroCanvas />
        </div>

        {/* Ambient gradient layers behind the canvas */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-hero" />
          {/* Glowing orb — top right */}
          <div
            className="absolute -top-32 -right-32 h-[520px] w-[520px] rounded-full opacity-20 blur-3xl"
            style={{ background: "radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)" }}
          />
          {/* Glowing orb — bottom left */}
          <div
            className="absolute -bottom-24 -left-24 h-[400px] w-[400px] rounded-full opacity-15 blur-3xl"
            style={{ background: "radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)" }}
          />
        </div>

        {/* Hero content — parallax scroll out */}
        <motion.div
          style={{ y: heroY, opacity: heroOpa }}
          className="relative z-10 mx-auto max-w-7xl px-6 pt-28 pb-36 text-center"
        >
          {/* Badge */}
          <motion.div {...fadeUp(0)}>
            <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              Now with adaptive Level-5 exams
            </div>
          </motion.div>

          {/* Headline */}
          <motion.h1
            {...fadeUp(0.1)}
            className="mt-6 text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]"
          >
            Hire smarter with{" "}
            <span className="text-gradient">AI intelligence</span>
          </motion.h1>

          {/* Sub-headline */}
          <motion.p
            {...fadeUp(0.2)}
            className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground"
          >
            Hireo screens, examines, and explains — so your team makes confident,
            auditable hiring decisions in a fraction of the time.
          </motion.p>

          {/* CTAs */}
          <motion.div {...fadeUp(0.3)} className="mt-10 flex items-center justify-center gap-3">
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Button asChild size="lg" className="bg-gradient-primary shadow-glow hover:opacity-95">
                <Link to="/register">Get started <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Button asChild size="lg" variant="outline"><a href="#how">See how it works</a></Button>
            </motion.div>
          </motion.div>

          {/* Floating dashboard mockup */}
          <motion.div
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.35, ease }}
            className="relative mx-auto mt-20 max-w-5xl"
          >
            {/* Subtle glow under the card */}
            <div
              className="absolute -inset-4 rounded-3xl opacity-30 blur-2xl pointer-events-none"
              style={{ background: "radial-gradient(ellipse at 50% 80%, hsl(var(--primary)), transparent 70%)" }}
            />
            <div className="relative rounded-2xl border border-border/60 bg-card/80 backdrop-blur shadow-elevated p-2">
              <div className="rounded-xl bg-background border border-border/60 overflow-hidden">
                {/* Browser chrome */}
                <div className="flex items-center gap-1.5 px-3 py-2 border-b border-border/60 bg-card/50">
                  <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                  <span className="ml-3 text-xs text-muted-foreground">hireo.app/dashboard</span>
                </div>

                {/* Mock dashboard body */}
                <div className="grid grid-cols-3 gap-3 p-4">
                  {[
                    { w: "w-20", v: "124", sub: "Candidates" },
                    { w: "w-16", v: "87%", sub: "Match rate" },
                    { w: "w-24", v: "12",  sub: "Pending review" },
                  ].map((card, i) => (
                    <motion.div
                      key={card.sub}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.5 + i * 0.08, ease }}
                      className="rounded-lg border border-border/60 p-4 text-left"
                    >
                      <div className={`h-2 ${card.w} bg-muted rounded mb-3`} />
                      <div className="text-xl font-semibold text-gradient">{card.v}</div>
                      <div className="mt-1 text-xs text-muted-foreground">{card.sub}</div>
                      <div className="mt-2 h-1.5 w-full bg-muted rounded overflow-hidden">
                        <motion.div
                          className="h-full bg-gradient-primary rounded"
                          initial={{ width: "0%" }}
                          animate={{ width: `${40 + i * 22}%` }}
                          transition={{ duration: 0.8, delay: 0.8 + i * 0.1, ease }}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="px-4 pb-4 grid grid-cols-5 gap-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scaleY: 0 }}
                      animate={{ opacity: 1, scaleY: 1 }}
                      transition={{ duration: 0.35, delay: 0.75 + i * 0.06, ease }}
                      className="h-12 bg-muted/60 rounded"
                      style={{ transformOrigin: "bottom" }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4, duration: 0.6 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1"
        >
          <span className="text-xs text-muted-foreground/60">scroll</span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
            className="h-4 w-px bg-border/60"
          />
        </motion.div>
      </section>

      {/* ── How it works ──────────────────────────────────────────────────── */}
      <section id="how" className="mx-auto max-w-7xl px-6 py-28">
        <motion.div {...fadeUpView()} className="text-center max-w-2xl mx-auto">
          <p className="text-sm font-medium text-primary">How it works</p>
          <h2 className="mt-2 text-4xl font-semibold tracking-tight">From posting to offer in 4 layers</h2>
          <p className="mt-3 text-muted-foreground">Each layer is independently auditable, with humans in control at every step.</p>
        </motion.div>

        <div className="mt-14 grid md:grid-cols-4 gap-6 relative">
          {/* Connecting line behind the cards */}
          <div className="hidden md:block absolute top-10 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-transparent via-border to-transparent" />

          {steps.map((s, i) => (
            <motion.div key={s.title} {...fadeUpView(i * 0.09)}>
              <TiltCard className="h-full rounded-xl border border-border/60 shadow-card hover:shadow-elevated">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary text-primary-foreground shadow-glow">
                      <s.icon className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">Layer {i + 1}</span>
                  </div>
                  <h3 className="mt-4 font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
                </CardContent>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────────── */}
      <section id="features" className="bg-secondary/40 border-y border-border/60">
        <div className="mx-auto max-w-7xl px-6 py-28">
          <motion.div {...fadeUpView()} className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-medium text-primary">Built for hiring teams</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-tight">
              Everything you need to hire with confidence
            </h2>
          </motion.div>

          <div className="mt-14 grid md:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div key={f.title} {...fadeUpView(i * 0.07)}>
                <TiltCard className="h-full rounded-xl border border-border/60 bg-card shadow-card">
                  <CardContent className="p-6">
                    <motion.div
                      whileHover={{ scale: 1.12, rotate: 6 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
                    >
                      <f.icon className="h-5 w-5" />
                    </motion.div>
                    <h3 className="mt-4 font-semibold">{f.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
                  </CardContent>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats ─────────────────────────────────────────────────────────── */}
      <section id="stats" className="mx-auto max-w-7xl px-6 py-28">
        <motion.div {...fadeUpView()} className="text-center max-w-xl mx-auto mb-14">
          <p className="text-sm font-medium text-primary">Why Hireo</p>
          <h2 className="mt-2 text-4xl font-semibold tracking-tight">Numbers that matter</h2>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-6">
          {stats.map((s, i) => (
            <motion.div key={s.label} {...fadeUpView(i * 0.1)}>
              <AnimatedStat value={s.value} label={s.label} />
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-6 pb-28">
        <motion.div {...fadeUpView()}>
          <div className="relative rounded-3xl bg-gradient-primary p-12 text-center shadow-glow overflow-hidden">
            {/* Decorative orbs inside the CTA */}
            <div className="absolute -top-12 -right-12 h-56 w-56 rounded-full bg-white/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />

            <h2 className="relative text-3xl md:text-4xl font-semibold text-primary-foreground">
              Ready to hire smarter?
            </h2>
            <p className="relative mt-3 text-primary-foreground/80">
              Spin up your workspace in under a minute.
            </p>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="relative mt-8 inline-block"
            >
              <Button asChild size="lg" variant="secondary">
                <Link to="/register">Get started free <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border/60">
        <div className="mx-auto max-w-7xl px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>© 2026 Hireo Labs</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors"><Github className="h-4 w-4" /></a>
            <a href="#" className="hover:text-foreground transition-colors"><Twitter className="h-4 w-4" /></a>
          </div>
        </div>
      </footer>

    </div>
  );
}
