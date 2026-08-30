export function ScoreBar({ value, label, color = "primary" }: { value: number; label?: string; color?: "primary" | "violet" | "success" | "warning" | "destructive" }) {
  const bg = {
    primary: "bg-gradient-to-r from-primary to-primary-glow",
    violet: "bg-accent-violet",
    success: "bg-success",
    warning: "bg-warning",
    destructive: "bg-destructive",
  }[color];
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium tabular-nums">{value}</span>
        </div>
      )}
      <div className="h-2 rounded-full bg-secondary overflow-hidden">
        <div className={`h-full rounded-full ${bg} transition-all`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

export function ScoreDonut({ value, size = 88 }: { value: number; size?: number }) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} stroke="hsl(var(--muted) / 0)" strokeWidth="8" fill="none" className="stroke-secondary" />
        <circle
          cx={size/2} cy={size/2} r={r} strokeWidth="8" fill="none" strokeLinecap="round"
          stroke="url(#scoreGrad)" strokeDasharray={c} strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.54 0.22 277)" />
            <stop offset="100%" stopColor="oklch(0.55 0.26 295)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-semibold tabular-nums">{value}</span>
        <span className="text-[10px] text-muted-foreground -mt-0.5">score</span>
      </div>
    </div>
  );
}
