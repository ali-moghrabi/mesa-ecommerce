import type { ComponentProps } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Form controls. Native elements (no JS) styled to the theme; 16px text on phones so
 * iOS doesn't zoom on focus. Invalid state comes from aria-invalid.
 */
const control = [
  "w-full min-w-0 rounded-md border border-input bg-background text-base text-foreground md:text-[0.9375rem]",
  "transition-[border-color,box-shadow] duration-150 outline-none",
  "placeholder:text-muted-foreground/80",
  "hover:border-foreground/40",
  "focus-visible:border-foreground focus-visible:ring-3 focus-visible:ring-ring/15",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
  "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20",
].join(" ");

function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(control, "h-12 px-4", className)} {...props} />;
}

function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea data-slot="textarea" className={cn(control, "min-h-28 px-4 py-3 leading-relaxed", className)} {...props} />
  );
}

function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="select"
        className={cn(control, "h-12 cursor-pointer appearance-none ps-4 pe-11", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}

function Checkbox({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <span className={cn("relative inline-flex size-5 shrink-0", className)}>
      <input
        type="checkbox"
        data-slot="checkbox"
        className={cn(
          "peer size-5 cursor-pointer appearance-none rounded-sm border border-input bg-background",
          "transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/25",
          "checked:border-primary checked:bg-primary disabled:opacity-50",
        )}
        {...props}
      />
      <Check
        aria-hidden
        strokeWidth={3.5}
        className="pointer-events-none absolute inset-0.5 size-4 scale-50 text-primary-foreground opacity-0 transition-[opacity,transform] duration-150 peer-checked:scale-100 peer-checked:opacity-100"
      />
    </span>
  );
}

export { Input, Textarea, Select, Checkbox };
