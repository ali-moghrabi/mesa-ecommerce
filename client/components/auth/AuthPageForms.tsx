"use client";

import { useRouter } from "next/navigation";
import type { Dispatch, SetStateAction } from "react";
import QueryWrapper from "@/components/providers/query-wrapper";
import SignInForm from "./SignInForm";
import SignUpForm from "./SignUpForm";

/**
 * The template's sign-in/up forms were built for dialogs (open/close setters). On the shop they
 * live on /sign-in and /sign-up, so "close" means go to `next` and "open the other" means navigate.
 */
function useNavSetters(next: string) {
  const router = useRouter();
  const go = (href: string): Dispatch<SetStateAction<boolean>> => (open) => {
    if (open === true) router.push(href);
  };
  const done: Dispatch<SetStateAction<boolean>> = (open) => {
    if (open === false) {
      router.replace(next);
      router.refresh();
    }
  };
  return { go, done };
}

export function SignInPageForm({ brandName, next }: { brandName: string; next: string }) {
  const { go, done } = useNavSetters(next);
  return (
    <QueryWrapper>
      <SignInForm
        brandName={brandName}
        setSignInDialogOpen={done}
        setSignUpDialogOpen={go(`/sign-up?next=${encodeURIComponent(next)}`)}
      />
    </QueryWrapper>
  );
}

export function SignUpPageForm({ next }: { next: string }) {
  const { go } = useNavSetters(next);
  const signIn = go(`/sign-in?next=${encodeURIComponent(next)}&welcome=1`);
  return (
    <QueryWrapper>
      <SignUpForm setSignInDialogOpen={signIn} setSignUpDialogOpen={() => undefined} />
    </QueryWrapper>
  );
}
