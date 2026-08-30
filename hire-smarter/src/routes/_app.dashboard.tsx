import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, Users, ClipboardCheck, TrendingUp, Plus, ArrowUpRight, Activity, Mail, Brain, CheckCircle2, XCircle, Zap } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/Badges";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTransition } from "@/components/layout/PageTransition";
import { api, type ActivityEvent } from "@/lib/api";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Hireo" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: jobs = [], isLoading } = useQuery({ queryKey: ["jobs"], queryFn: api.getJobs });
  const { data: activity = [] } = useQuery({ queryKey: ["activity"], queryFn: () => api.getActivityFeed(20), refetchInterval: 5000 });

  const activeJobs = jobs.filter((j) => j.status === "active");
  const avg = jobs.length ? Math.round(jobs.reduce((a, j) => a + (j.salary_min || 0), 0) / jobs.length / 1000) : 0;

  if (isLoading) return <DashboardSkeleton />;

  return (
    <PageTransition>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Welcome back, Maya</h1>
          <p className="mt-1 text-muted-foreground">Here's what's happening across your hiring pipeline.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/reviews"><ClipboardCheck className="mr-2 h-4 w-4" />Review Queue</Link></Button>
          <Button asChild className="bg-gradient-primary shadow-glow hover:opacity-95">
            <Link to="/jobs/create"><Plus className="mr-2 h-4 w-4" />Create Job</Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Jobs" value={activeJobs.length} delta={`${jobs.length} total`} icon={Briefcase} accent="primary" />
        <StatCard label="Total Postings" value={jobs.length} delta="All time" icon={Users} accent="violet" />
        <StatCard label="Pending Reviews" value={0} delta="Check queue" icon={ClipboardCheck} accent="warning" />
        <StatCard label="Avg. Salary" value={`$${avg}k`} delta="Across roles" icon={TrendingUp} accent="success" />
      </div>

      <div className="mt-8 grid lg:grid-cols-[1fr_380px] gap-6">
        {/* Jobs table */}
        <Card className="border-border/60 shadow-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>All jobs</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">Your postings and their pipeline health.</p>
            </div>
            <Button asChild variant="ghost" size="sm"><Link to="/jobs">View all <ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Link></Button>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Work Mode</TableHead>
                  <TableHead className="text-right pr-6"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((j) => (
                  <TableRow key={j.id} className="group">
                    <TableCell className="pl-6">
                      <div className="font-medium">{j.role_title}</div>
                      <div className="text-xs text-muted-foreground">{j.department} · {j.company_name}</div>
                    </TableCell>
                    <TableCell><StatusBadge status={j.status} /></TableCell>
                    <TableCell className="text-sm capitalize">{j.work_mode?.replace("_", " ")}</TableCell>
                    <TableCell className="text-right pr-6">
                      <Button asChild size="sm" variant="ghost">
                        <Link to="/jobs/$id" params={{ id: j.id }}>Open</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Live Activity Feed */}
        <Card className="border-border/60 shadow-card h-fit max-h-[520px] overflow-hidden flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Live Activity</CardTitle>
              <span className="ml-auto inline-flex h-2 w-2 rounded-full bg-success animate-pulse" />
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
            {activity.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No activity yet.</p>}
            {activity.map((ev) => (
              <ActivityItem key={ev.id} event={ev} />
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

function ActivityItem({ event }: { event: ActivityEvent }) {
  const icon = getStageIcon(event.stage, event.event);
  const time = event.created_at ? formatRelative(event.created_at) : "";

  return (
    <div className="flex gap-3 py-2 border-b border-border/40 last:border-0">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="text-sm leading-snug">{event.message}</div>
        <div className="text-[10px] text-muted-foreground mt-0.5">{time}</div>
      </div>
    </div>
  );
}

function getStageIcon(stage: string, event: string) {
  if (event.includes("approved")) return <CheckCircle2 className="h-4 w-4 text-success" />;
  if (event.includes("rejected")) return <XCircle className="h-4 w-4 text-destructive" />;
  if (stage === "email") return <Mail className="h-4 w-4 text-blue-500" />;
  if (stage === "scoring") return <Brain className="h-4 w-4 text-violet-500" />;
  if (stage === "job") return <Briefcase className="h-4 w-4 text-primary" />;
  return <Zap className="h-4 w-4 text-muted-foreground" />;
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-4 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-28" />)}</div>
      <Skeleton className="h-64" />
    </div>
  );
}
