import { useRouterState, Link, useNavigate } from "@tanstack/react-router";
import { Bell, Search, Moon, Sun, LogOut } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authApi } from "@/lib/api";

function Crumbs() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const parts = pathname.split("/").filter(Boolean);
  return (
    <nav className="hidden md:flex items-center text-sm text-muted-foreground gap-1.5">
      <Link to="/dashboard" className="hover:text-foreground transition-base">Hireo</Link>
      {parts.map((p, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <span className="text-muted-foreground/40">/</span>
          <span className={i === parts.length - 1 ? "text-foreground font-medium capitalize" : "capitalize"}>
            {p.length > 14 ? p.slice(0, 8) + "…" : p}
          </span>
        </span>
      ))}
    </nav>
  );
}

export function TopBar() {
  const [dark, setDark] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  async function handleLogout() {
    await authApi.logout();
    toast.success("Logged out");
    nav({ to: "/login" });
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/80 backdrop-blur px-4">
      <SidebarTrigger className="-ml-1" />
      <Crumbs />
      <div className="ml-auto flex items-center gap-2">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search…  ⌘K" className="pl-8 h-9 w-64 bg-secondary/50 border-transparent focus-visible:bg-card" />
        </div>
        <Button variant="ghost" size="icon" onClick={() => setDark((d) => !d)} aria-label="Toggle theme">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <Badge className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 text-[10px] bg-primary">3</Badge>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
