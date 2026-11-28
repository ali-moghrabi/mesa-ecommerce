"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CONSENT_COOKIE } from "@/lib/consent";

/** Bottom consent card. Analytics scripts load only after "all" (wired in M9). */
export function CookieBanner({
  text,
  policyHref,
}: {
  text: { message: string; acceptLabel: string; declineLabel: string };
  policyHref?: string;
}) {
  const [chosen, setChosen] = useState(false);
  if (chosen) return null;

  // Consent lives in a first-party cookie so the server can read it later (analytics in M9).
  const choose = (value: "all" | "essential") => {
    document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${60 * 60 * 24 * 180}; Path=/; SameSite=Lax`;
    document.documentElement.setAttribute("data-consent", "");
    setChosen(true);
  };

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto grid max-w-lg gap-4 rounded-xl border border-border bg-background p-5 shadow-float in-data-consent:hidden md:inset-x-auto md:end-6 md:bottom-6"
    >
      <p className="text-sm leading-relaxed">
        {text.message}{" "}
        {policyHref && (
          <Link href={policyHref} className="underline underline-offset-2">
            Privacy policy
          </Link>
        )}
      </p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => choose("all")}>
          {text.acceptLabel}
        </Button>
        <Button size="sm" variant="outline" onClick={() => choose("essential")}>
          {text.declineLabel}
        </Button>
      </div>
    </div>
  );
}
