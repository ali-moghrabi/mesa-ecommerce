import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getConfig } from "@/config/loader";
import { getUserSession } from "@/lib/auth/get-user";
import { AuthPageFrame } from "@/components/auth/AuthPageFrame";
import { SignUpPageForm } from "@/components/auth/AuthPageForms";
import { safeNext } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignUpPage(props: PageProps<"/sign-up">) {
  return (
    <Suspense>
      <SignUp {...props} />
    </Suspense>
  );
}

async function SignUp({ searchParams }: PageProps<"/sign-up">) {
  const { next } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);
  if (await getUserSession()) redirect(target);
  const { brand } = getConfig();

  return (
    <AuthPageFrame title="Create your account" description={`Faster checkout, order tracking and your wishlist at ${brand.name}.`}>
      <SignUpPageForm next={target} />
    </AuthPageFrame>
  );
}
