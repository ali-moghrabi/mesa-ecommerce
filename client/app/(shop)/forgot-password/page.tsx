import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/auth/get-user";
import { FALLBACK_ROUTE } from "@/lib/auth/routes";
import { ForgotPasswordForm } from "@/components/auth/PasswordReset";
import QueryWrapper from "@/components/providers/query-wrapper";

export function generateMetadata(): Metadata {
  return {
    title: "Forgot your password?",
    robots: { index: false },
  };
}

/** Session- and request-dependent: rendered inside Suspense (Cache Components). */
export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[60dvh]" />}>
      <ForgotPasswordPageContent />
    </Suspense>
  );
}

async function ForgotPasswordPageContent() {
  if (await getUserSession()) redirect(FALLBACK_ROUTE);
  return (
    <QueryWrapper>
      <ForgotPasswordForm />
    </QueryWrapper>
  );
}
