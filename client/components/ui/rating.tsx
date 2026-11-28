import { cn } from "@/lib/utils";

const STAR =
  "M12 2.5l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.4l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95z";

/** Read-only star rating with partial fill (4.6 → 4 full stars + 60%). */
function Rating({
  value,
  count,
  size = "sm",
  className,
}: {
  value: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(5, value));
  const px = size === "sm" ? 14 : 18;

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="relative inline-flex" role="img" aria-label={`Rated ${clamped.toFixed(1)} out of 5`}>
        <Stars px={px} className="text-foreground/15" />
        <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${(clamped / 5) * 100}%` }}>
          <Stars px={px} className="text-foreground" />
        </span>
      </span>
      {count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">({count})</span>}
    </div>
  );
}

function Stars({ px, className }: { px: number; className?: string }) {
  return (
    <span className={cn("flex gap-0.5", className)} aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width={px} height={px} viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

export { Rating };
