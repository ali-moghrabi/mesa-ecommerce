import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container-page grid min-h-[70dvh] content-center justify-items-start gap-6 py-24">
      <p className="text-eyebrow text-muted-foreground">404</p>
      <h1 className="text-display max-w-[12ch]">This page wandered off.</h1>
      <p className="max-w-md text-lg text-muted-foreground">The link may be old, or the product is no longer available.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          Back to the shop
        </Link>
        <Link href="/search" className={buttonVariants({ size: "lg", variant: "outline" })}>
          Search
        </Link>
      </div>
    </main>
  );
}
