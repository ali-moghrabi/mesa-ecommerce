import Link from "next/link";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/toast";

/** Centered card for sign-in, sign-up, password reset and email verification. */
export function AuthPageFrame({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="container-page grid min-h-[calc(100dvh-10rem)] place-items-center py-12 md:py-20">
      <div className="w-full max-w-md">
        <div className="mb-8 grid gap-2 text-center">
          <h1 className="text-headline">{title}</h1>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
      </div>
      <Toaster />
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-foreground underline underline-offset-4 hover:opacity-70">
      {children}
    </Link>
  );
}
