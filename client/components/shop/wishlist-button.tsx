"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Heart toggle. The pop + burst confirm the action (motion with a purpose).
 * M1: local state only; M8 wires it to the wishlist API / localStorage.
 */
function WishlistButton({
  productTitle,
  defaultActive = false,
  className,
}: {
  productTitle: string;
  defaultActive?: boolean;
  className?: string;
}) {
  const [active, setActive] = useState(defaultActive);

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `Remove ${productTitle} from wishlist` : `Save ${productTitle} to wishlist`}
      onClick={() => setActive((a) => !a)}
      className={cn(
        "relative grid size-10 place-items-center rounded-full bg-background/80 text-foreground backdrop-blur-sm",
        "transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none",
        className,
      )}
    >
      <m.span
        key={String(active)}
        initial={{ scale: active ? 0.6 : 1 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 600, damping: 15 }}
        className="grid place-items-center"
      >
        <Heart className={cn("size-[18px] transition-colors", active && "fill-accent text-accent")} strokeWidth={1.75} />
      </m.span>
      <AnimatePresence>
        {active && (
          <m.span
            key="burst"
            aria-hidden
            initial={{ scale: 0.4, opacity: 0.55 }}
            animate={{ scale: 1.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent"
          />
        )}
      </AnimatePresence>
    </button>
  );
}

export { WishlistButton };
