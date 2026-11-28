"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { LazyMotion, MotionConfig } from "motion/react";
import type { ComponentProps } from "react";

// Animation features load after hydration, in their own chunk (storefront JS budget).
const loadFeatures = () => import("./motion-features").then((m) => m.default);

/**
 * Light/dark (next-themes) + motion setup.
 * LazyMotion keeps the motion bundle small: components use `m.*`, never `motion.*` (strict).
 * MotionConfig reducedMotion="user" turns transforms off when the OS asks for reduced motion.
 */
export function Providers({
  children,
  ...theme
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...theme}>
      <LazyMotion features={loadFeatures} strict>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </LazyMotion>
    </NextThemesProvider>
  );
}
