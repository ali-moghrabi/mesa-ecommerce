"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * "Quick add" on product cards. Shows a check for a moment to confirm the add.
 * M1: visual only; M4 calls the cart API and opens the cart drawer.
 */
function QuickAddButton({
  productTitle,
  disabled = false,
  variant = "pill",
  className,
}: {
  productTitle: string;
  disabled?: boolean;
  /** pill: "Add" label on desktop hover; icon: round icon (overlay cards, phones). */
  variant?: "pill" | "icon";
  className?: string;
}) {
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = () => {
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1400);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={`Add ${productTitle} to cart`}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 overflow-hidden font-medium",
        "bg-primary text-primary-foreground transition-[opacity,transform] duration-200 active:scale-95",
        "focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:opacity-40",
        variant === "pill" ? "h-10 rounded-button px-4 text-sm" : "size-10 rounded-full",
        className,
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={added ? "added" : "add"}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -14, opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="inline-flex items-center gap-1.5"
        >
          {added ? <Check className="size-4" /> : <Plus className="size-4" />}
          {variant === "pill" && <span>{added ? "Added" : "Add"}</span>}
        </m.span>
      </AnimatePresence>
      <span className="sr-only" aria-live="polite">
        {added ? `${productTitle} added to cart` : ""}
      </span>
    </button>
  );
}

export { QuickAddButton };
