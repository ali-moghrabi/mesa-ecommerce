import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getConfig } from "@/config/loader";
import { getUserSession } from "@/lib/auth/get-user";
import { AuthPageFrame } from "@/components/auth/AuthPageFrame";
import { SignInPageForm } from "@/components/auth/AuthPageForms";
import { safeNext } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage(props: PageProps<"/sign-in">) {
  return (
    <Suspense>
      <SignIn {...props} />
    </Suspense>
  );
}

async function SignIn({ searchParams }: PageProps<"/sign-in">) {
  const { next, welcome } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);
  if (await getUserSession()) redirect(target);
  const { brand } = getConfig();

  return (
    <AuthPageFrame
      title={welcome ? "Check your email" : "Welcome back"}
      description={
        welcome
          ? "We sent you a link to confirm your address. You can sign in now."
          : `Sign in to your ${brand.name} account.`
      }
    >
      <SignInPageForm brandName={brand.name} next={target} />
    </AuthPageFrame>
  );
}
