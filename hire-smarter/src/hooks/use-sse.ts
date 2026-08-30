import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

/**
 * Connects to the backend SSE stream and invalidates React Query cache
 * when the backend broadcasts changes (new candidate scored, job created, etc.)
 */
export function useSSE() {
  const qc = useQueryClient();

  useEffect(() => {
    const es = new EventSource("/api/events/stream");

    es.addEventListener("invalidate", (e) => {
      try {
        const data = JSON.parse(e.data);
        const keys: string[] = data.keys || [];
        keys.forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
      } catch { /* ignore parse errors */ }
    });

    es.onerror = () => {
      // EventSource auto-reconnects, no action needed
    };

    return () => es.close();
  }, [qc]);
}
