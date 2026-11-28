"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Full-height slide-in menu on a native <dialog> (focus trap, Esc and inert background for free).
 * The panel slides with a CSS transform transition; reduced motion makes it instant (globals.css).
 */
export function MobileMenu({
  links,
  brandName,
  className,
}: {
  links: { label: string; href: string }[];
  brandName: string;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className={cn("grid size-10 place-items-center rounded-full hover:bg-foreground/[0.06]", className)}
      >
        <Menu className="size-5" strokeWidth={1.75} />
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === ref.current && setOpen(false)}
        aria-label={`${brandName} menu`}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/40"
      >
        <div
          className={cn(
            "flex h-full w-[min(88vw,24rem)] flex-col bg-background text-foreground shadow-float",
            "transition-transform duration-300 ease-out-soft starting:-translate-x-full rtl:starting:translate-x-full",
          )}
        >
          <div className="flex h-16 items-center justify-between px-4">
            <span className="font-heading text-lg">{brandName}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="grid size-10 place-items-center rounded-full hover:bg-foreground/[0.06]"
            >
              <X className="size-5" strokeWidth={1.75} />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-4 pt-4">
            <ul className="grid">
              {links.map((l) => (
                <li key={l.href} className="border-b border-border">
                  <Link href={l.href} onClick={() => setOpen(false)} className="flex h-14 items-center font-heading text-2xl">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid gap-1 border-t border-border p-4 text-sm">
            <Link href="/account" onClick={() => setOpen(false)} className="py-2">
              Account
            </Link>
            <Link href="/track" onClick={() => setOpen(false)} className="py-2">
              Track an order
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
