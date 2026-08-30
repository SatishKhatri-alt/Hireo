/**
 * AnimatedStat — count-up animation when scrolled into view.
 *
 * Motion spec (from motion.md):
 *  - Counts from 0 to target value over 1200ms, ease-out curve
 *  - Fires once when element enters viewport (Intersection Observer)
 *  - Supports numeric values (integer or float) + optional prefix/suffix
 *  - Reduced-motion: displays final value immediately, no count-up
 */

import { useRef, useState, useEffect } from "react";

interface AnimatedStatProps {
  /** The final value to count up to. Can be a number or a display string like "10x" */
  value: string;
  label: string;
  className?: string;
}

// Parse a display string like "10x", "87%", "0" into { numeric, prefix, suffix }
function parseValue(raw: string): { numeric: number; prefix: string; suffix: string } {
  const match = raw.match(/^([^0-9]*)([0-9]+(?:\.[0-9]+)?)([^0-9]*)$/);
  if (!match) return { numeric: 0, prefix: "", suffix: raw };
  return {
    prefix:  match[1] ?? "",
    numeric: parseFloat(match[2] ?? "0"),
    suffix:  match[3] ?? "",
  };
}

function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

const DURATION = 1200; // ms

export function AnimatedStat({ value, label, className = "" }: AnimatedStatProps) {
  const { numeric, prefix, suffix } = parseValue(value);

  const [displayed, setDisplayed] = useState(0);
  const [started,   setStarted]   = useState(false);
  const ref         = useRef<HTMLDivElement>(null);
  const rafRef      = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Kick off count-up
  const startCount = () => {
    if (started) return;
    setStarted(true);

    if (prefersReduced) {
      setDisplayed(numeric);
      return;
    }

    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed  = now - startTimeRef.current;
      const progress = Math.min(elapsed / DURATION, 1);
      const eased    = easeOut(progress);
      setDisplayed(Math.round(eased * numeric));

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplayed(numeric);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  // Intersection Observer — fires once on entry
  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => { if (entry?.isIntersecting) startCount(); },
      { threshold: 0.4 },
    );

    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Format: show decimal if the original was a float
  const isFloat   = numeric % 1 !== 0;
  const formatted = isFloat ? displayed.toFixed(1) : String(displayed);

  return (
    <div ref={ref} className={`rounded-2xl border border-border/60 bg-card p-10 shadow-card text-center ${className}`}>
      <div className="text-5xl font-semibold text-gradient tabular-nums">
        {prefix}{formatted}{suffix}
      </div>
      <div className="mt-2 text-sm text-muted-foreground">{label}</div>
    </div>
  );
}
