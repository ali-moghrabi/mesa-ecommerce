import { cn } from "@/lib/utils";
import { formatMoney, formatSecondary, percentOff } from "@/lib/money";

export type SecondaryCurrency = { code: string; rate: number; roundTo: number };

/**
 * Display-only price (amounts come from the API in minor units).
 * Sale: price in the accent colour, compare-at struck through, optional "-20%".
 * `secondary` adds the LBP line ("≈ 4,050,000 LBP").
 */
function Price({
  amount,
  compareAt,
  currency,
  secondary,
  from = false,
  showPercent = false,
  size = "md",
  className,
}: {
  amount: number;
  compareAt?: number | null;
  currency: string;
  secondary?: SecondaryCurrency | null;
  /** "From $12" for products whose variants differ in price. */
  from?: boolean;
  showPercent?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const off = percentOff(amount, compareAt);
  const onSale = off > 0;

  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <div
        className={cn(
          "flex flex-wrap items-baseline gap-x-2 tabular-nums",
          size === "sm" && "text-sm",
          size === "md" && "text-[0.9375rem]",
          size === "lg" && "text-2xl font-medium tracking-tight",
        )}
      >
        <span className={cn("font-medium", onSale && "text-accent")}>
          {from && <span className="me-1 font-normal text-muted-foreground">From</span>}
          {formatMoney(amount, { currency })}
        </span>
        {onSale && (
          <>
            <s className="text-muted-foreground decoration-1" aria-label={`Was ${formatMoney(compareAt!, { currency })}`}>
              {formatMoney(compareAt!, { currency })}
            </s>
            {showPercent && <span className="text-xs font-semibold text-accent">−{off}%</span>}
          </>
        )}
      </div>
      {secondary && (
        <span className={cn("text-muted-foreground tabular-nums", size === "lg" ? "text-sm" : "text-xs")}>
          ≈ {formatSecondary(amount, secondary)}
        </span>
      )}
    </div>
  );
}

export { Price };
