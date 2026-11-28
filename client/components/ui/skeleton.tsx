import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Loading placeholder with a transform-only shimmer (no layout or paint animation). */
function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "relative overflow-hidden rounded-md bg-muted",
        "after:absolute after:inset-0 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-foreground/[0.05] after:to-transparent",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
