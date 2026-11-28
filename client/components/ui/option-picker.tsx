"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export type OptionValue = {
  id: string;
  label: string;
  /** Hex colour → rendered as a swatch (options listed in catalog.swatchOptions). */
  swatch?: string;
  /** Combination sold out / unavailable: still selectable (to show "Sold out"), but crossed out. */
  unavailable?: boolean;
};

/**
 * Variant option picker (radio group): colour swatches or text chips.
 * Native radios underneath, so keyboard and screen readers work without extra code.
 */
function OptionPicker({
  name,
  values,
  value,
  onChange,
  className,
}: {
  name: string;
  values: OptionValue[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  const group = useId();
  const selected = values.find((v) => v.id === value);
  const swatches = values.every((v) => v.swatch);

  return (
    <fieldset className={cn("grid gap-3", className)}>
      <legend className="mb-3 flex gap-2 text-sm">
        <span className="font-medium">{name}</span>
        {selected && <span className="text-muted-foreground">{selected.label}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => {
          const id = `${group}-${v.id}`;
          return (
            <label
              key={v.id}
              htmlFor={id}
              title={v.label}
              className={cn(
                "relative cursor-pointer select-none",
                "has-focus-visible:ring-3 has-focus-visible:ring-ring/30 has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background",
                swatches
                  ? "size-10 rounded-full p-[3px] ring-1 ring-transparent transition-shadow has-checked:ring-foreground"
                  : [
                      "inline-flex h-11 min-w-12 items-center justify-center rounded-button border border-input px-4 text-sm transition-colors",
                      "hover:border-foreground/60 has-checked:border-foreground has-checked:bg-foreground has-checked:text-background",
                    ],
                v.unavailable && !swatches && "text-muted-foreground line-through decoration-1",
              )}
            >
              <input
                id={id}
                type="radio"
                name={`${group}-${name}`}
                value={v.id}
                checked={v.id === value}
                onChange={() => onChange(v.id)}
                className="sr-only"
              />
              {swatches ? (
                <span
                  className="relative block size-full overflow-hidden rounded-full border border-foreground/10"
                  style={{ backgroundColor: v.swatch }}
                >
                  {v.unavailable && (
                    <span className="absolute inset-0 m-auto h-px w-[140%] -translate-x-[15%] rotate-45 bg-background/90" />
                  )}
                </span>
              ) : (
                v.label
              )}
              <span className="sr-only">{v.unavailable ? " (sold out)" : ""}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export { OptionPicker };
