import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

/**
 * Prefetches all key data on app mount (after login).
 * React Query's staleTime (4 min) ensures these don't refetch until stale.
 */
export function usePrefetch() {
  const qc = useQueryClient();

  useEffect(() => {
    qc.prefetchQuery({ queryKey: ["jobs"], queryFn: api.getJobs });
    qc.prefetchQuery({ queryKey: ["interviews"], queryFn: () => api.getInterviews() });
    qc.prefetchQuery({ queryKey: ["audit"], queryFn: () => api.getAllAuditLogs() });
    qc.prefetchQuery({ queryKey: ["activity"], queryFn: () => api.getActivityFeed() });
  }, [qc]);
}
