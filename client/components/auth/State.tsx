import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Big centered status (email verified, link expired…). From mesa-template, on theme tokens. */
const TONES = {
  brand: "bg-primary text-primary-foreground",
  success: "bg-success text-white",
  warning: "bg-accent text-accent-foreground",
  neutral: "bg-foreground/10 text-foreground/70",
};

export function State({
  icon,
  tone,
  title,
  children,
}: {
  icon: ReactNode;
  tone: keyof typeof TONES;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
      <span
        className={cn("relative mx-auto grid size-18 place-items-center rounded-[1.4rem] [&_svg]:size-8", TONES[tone])}
      >
        {icon}
      </span>
      <h1 className="mt-6 text-title">{title}</h1>
      <div className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}
