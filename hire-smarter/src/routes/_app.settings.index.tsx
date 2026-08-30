import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useState } from "react";
import { PageTransition } from "@/components/layout/PageTransition";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/settings/")({
  head: () => ({ meta: [{ title: "Settings — Hireo" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [weights, setWeights] = useState({ skill: 30, exp: 20, proj: 15, gh: 10, dom: 15, comm: 10 });
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  const set = (k: keyof typeof weights, v: number) => setWeights((w) => ({ ...w, [k]: v }));
  const [mode, setMode] = useState("Standard");

  return (
    <PageTransition>
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-muted-foreground">Manage your profile, workflow, and notifications.</p>

      <div className="mt-8 grid lg:grid-cols-2 gap-6">
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="font-semibold">Profile</h3>
            <div className="mt-4 flex items-center gap-4">
              <Avatar className="h-16 w-16"><AvatarFallback className="bg-gradient-primary text-primary-foreground">MC</AvatarFallback></Avatar>
              <Button variant="outline" size="sm">Change avatar</Button>
            </div>
            <div className="mt-5 space-y-4">
              <div><Label>Name</Label><Input defaultValue="Maya Chen" className="mt-1.5" /></div>
              <div><Label>Email</Label><Input defaultValue="maya@hireo.app" className="mt-1.5" /></div>
              <div><Label>Role</Label><Input defaultValue="Hiring Manager" className="mt-1.5" /></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardContent className="p-6">
            <h3 className="font-semibold">Organization</h3>
            <div className="mt-4 space-y-4">
              <div><Label>Company name</Label><Input defaultValue="Hireo Labs" className="mt-1.5" /></div>
              <div>
                <Label>Logo</Label>
                <div className="mt-1.5 flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-gradient-primary shadow-glow" />
                  <Button variant="outline" size="sm">Upload</Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card lg:col-span-2">
          <CardContent className="p-6">
            <h3 className="font-semibold">Workflow configuration</h3>
            <p className="text-sm text-muted-foreground mt-1">Choose how many reviewers must approve each candidate.</p>
            <RadioGroup value={mode} onValueChange={setMode} className="mt-4 grid md:grid-cols-3 gap-2">
              {["Simple", "Standard", "Enterprise"].map((m) => (
                <label key={m} className={`cursor-pointer rounded-lg border p-4 transition-base ${mode === m ? "border-primary bg-primary/5 shadow-card" : "border-border hover:border-primary/40"}`}>
                  <RadioGroupItem value={m} className="sr-only" />
                  <div className="font-medium">{m}</div>
                  <div className="text-xs text-muted-foreground mt-1">{m === "Simple" ? "1 approver" : m === "Standard" ? "2 approvers" : "3+ approvers with override committee"}</div>
                </label>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card lg:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Scoring weights</h3>
              <span className={`text-xs font-medium tabular-nums ${sum === 100 ? "text-success" : "text-warning-foreground"}`}>Total: {sum}%</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">Balance how Layer 2 scoring weights each signal.</p>
            <div className="mt-5 grid md:grid-cols-2 gap-x-8 gap-y-5">
              {([
                ["skill", "Skill match"], ["exp", "Experience"], ["proj", "Projects"],
                ["gh", "GitHub"], ["dom", "Domain"], ["comm", "Communication"],
              ] as const).map(([k, l]) => (
                <div key={k}>
                  <div className="flex justify-between text-sm"><span>{l}</span><span className="tabular-nums font-medium">{weights[k]}%</span></div>
                  <Slider className="mt-2" min={0} max={50} step={1} value={[weights[k]]} onValueChange={([v]) => set(k, v)} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card lg:col-span-2">
          <CardContent className="p-6">
            <h3 className="font-semibold">Notifications</h3>
            <div className="mt-4 divide-y divide-border/60">
              {[
                "Email me when a new candidate applies",
                "Email me when an exam is completed",
                "Email me when an override is requested",
              ].map((l) => (
                <div key={l} className="flex items-center justify-between py-3">
                  <span className="text-sm">{l}</span>
                  <Switch defaultChecked />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex justify-end">
        <Button className="bg-gradient-primary shadow-glow hover:opacity-95" onClick={() => toast.success("Settings saved")}>Save changes</Button>
      </div>
    </PageTransition>
  );
}
