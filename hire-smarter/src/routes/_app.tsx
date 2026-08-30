import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { TopBar } from "@/components/layout/TopBar";
import { tokenStore } from "@/lib/api";
import { useSSE } from "@/hooks/use-sse";
import { usePrefetch } from "@/hooks/use-prefetch";

export const Route = createFileRoute("/_app")({
  // Guard: redirect to /login if no access token is present (client-only)
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    if (!tokenStore.getAccess()) {
      throw redirect({ to: "/login" });
    }
  },
  component: AppLayout,
});

function AppLayout() {
  useSSE();
  usePrefetch();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col">
          <TopBar />
          <main className="flex-1">
            <div className="mx-auto max-w-7xl px-6 py-8">
              <Outlet />
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
