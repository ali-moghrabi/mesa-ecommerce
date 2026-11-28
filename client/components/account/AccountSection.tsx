import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One card on the account page; the sticky section nav highlights it while in view. */
export function Section({
  id,
  title,
  description,
  children,
  footer,
  tone,
  highlight,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  tone?: "danger";
  /** Draws attention to the section (the visitor was sent here for it) */
  highlight?: boolean;
}) {
  return (
    <section
      id={id}
      data-account-section
      aria-labelledby={`${id}-title`}
      className={cn(
        "scroll-mt-[calc(var(--nav-height,4.5rem)+4.5rem)] overflow-hidden rounded-[calc(var(--radius,0.75rem)*1.8)] border bg-background transition-shadow duration-700 lg:scroll-mt-[calc(var(--nav-height,4.5rem)+2rem)]",
        tone === "danger" ? "border-destructive/30" : "border-foreground/10",
        highlight && "border-primary/40 ring-4 ring-primary/15",
      )}
    >
      <div className="px-5 pt-5 sm:px-7 sm:pt-6">
        <h2
          id={`${id}-title`}
          className={cn(
            "text-xl font-semibold tracking-tight",
            tone === "danger" && "text-destructive",
          )}
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1 max-w-2xl text-[15px] text-pretty text-foreground/60">
            {description}
          </p>
        )}
      </div>
      {children && (
        <div className="px-5 pt-5 pb-6 sm:px-7 sm:pb-7">{children}</div>
      )}
      {footer && (
        <div className="flex flex-col-reverse gap-3 border-t border-foreground/10 bg-foreground/2.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          {footer}
        </div>
      )}
    </section>
  );
}
