import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Buttons. Shape comes from theme.radius/buttonShape (rounded-button), colours from the theme.
 * With theme.buttonStyle = "outline", the primary variant renders as an outline button
 * (the root <html> carries data-button-style).
 * A native <button> (no Base UI): server-renderable and adds nothing to the storefront JS.
 * For links styled as buttons, use buttonVariants() on <Link>.
 */
const PRIMARY = [
  "bg-primary text-primary-foreground hover:bg-primary/88",
  "in-data-[button-style=outline]:border-primary in-data-[button-style=outline]:bg-transparent in-data-[button-style=outline]:text-primary",
  "in-data-[button-style=outline]:hover:bg-primary in-data-[button-style=outline]:hover:text-primary-foreground",
];

const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-button border border-transparent",
    "font-medium whitespace-nowrap select-none outline-none",
    "transition-[background-color,border-color,color,transform,opacity] duration-200 ease-out-soft",
    "focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "active:not-disabled:scale-[0.97] disabled:pointer-events-none disabled:opacity-45",
    "aria-busy:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.1em]",
  ],
  {
    variants: {
      variant: {
        primary: PRIMARY,
        /** Alias used by the screens ported from mesa-template (shadcn naming). */
        default: PRIMARY,
        accent: "bg-accent text-accent-foreground hover:bg-accent/88",
        secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_6%)]",
        outline: "border-foreground/20 bg-transparent text-foreground hover:border-foreground hover:bg-foreground/[0.03]",
        ghost: "bg-transparent text-foreground hover:bg-foreground/[0.06]",
        link: "h-auto! rounded-none px-0! text-foreground underline decoration-foreground/30 underline-offset-[0.3em] hover:decoration-foreground",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-[0.9375rem]",
        lg: "h-13 px-7 text-base",
        "icon-sm": "size-9",
        icon: "size-11",
        "icon-lg": "size-13",
        // shadcn-named aliases for the screens ported from mesa-template (admin, account).
        default: "h-11 px-5 text-[0.9375rem]",
        xs: "h-8 gap-1 px-2.5 text-xs",
        "icon-xs": "size-8",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner, keeps the width, and blocks clicks (aria-busy). */
    loading?: boolean;
  };

function Button({ className, variant, size, block, loading = false, type = "button", children, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      data-slot="button"
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...props}
    >
      {loading ? (
        <>
          {/* opacity-0, not invisible: keeps the label as the accessible name while the spinner shows. */}
          <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
          <LoaderCircle aria-hidden className="absolute animate-spin" />
        </>
      ) : (
        children
      )}
    </button>
  );
}

export { Button, buttonVariants };
