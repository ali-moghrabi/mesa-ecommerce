import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Small status labels: product state on cards, order states in admin later. */
const badgeVariants = cva(
  "inline-flex h-6 items-center gap-1 rounded-sm px-2 text-[0.6875rem] font-semibold tracking-[0.06em] whitespace-nowrap uppercase [&_svg]:size-3",
  {
    variants: {
      variant: {
        neutral: "bg-secondary text-secondary-foreground",
        sale: "bg-accent text-accent-foreground",
        new: "bg-primary text-primary-foreground",
        soldOut: "bg-foreground/75 text-background backdrop-blur-sm",
        lowStock: "border border-accent/40 bg-background/85 text-accent backdrop-blur-sm",
        outline: "border border-foreground/25 bg-background/80 text-foreground backdrop-blur-sm",
        success: "bg-success/12 text-success",
        danger: "bg-destructive/12 text-destructive",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

function Badge({ className, variant, ...props }: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
