import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { SiteConfig } from "@/config/schema";

/** Thin top bar. One message on phones; all of them, separated, from tablet up. No JS. */
export function AnnouncementBar({ bar }: { bar: SiteConfig["layout"]["announcementBar"] }) {
  if (!bar.enabled || bar.messages.length === 0) return null;

  return (
    <div className="bg-foreground text-background">
      <div className="container-page flex h-9 items-center justify-center gap-6 text-xs tracking-wide">
        <p className="truncate md:hidden">{bar.messages[0]}</p>
        <ul className="hidden items-center gap-6 md:flex">
          {bar.messages.map((m, i) => (
            <li key={m} className="flex items-center gap-6">
              {i > 0 && <span aria-hidden className="size-1 rounded-full bg-background/40" />}
              {m}
            </li>
          ))}
        </ul>
        {bar.link && (
          <Link href={bar.link.href} className="hidden items-center gap-1 font-medium underline-offset-4 hover:underline lg:inline-flex">
            {bar.link.label} <ArrowRight className="size-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
