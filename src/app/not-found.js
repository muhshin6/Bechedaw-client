import Link from "next/link";
import { ArrowLeft, Compass, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex max-w-lg flex-col items-center text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-brand-green-soft text-brand-green">
          <SearchX className="size-8 stroke-[1.75]" />
        </div>
        <p className="mt-6 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          404 &middot; Page not found
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-brand-ink sm:text-4xl">
          This page wandered off
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
          The link may be broken, or the page might have moved. Let&apos;s get you back to the
          marketplace.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="h-11 rounded-xl bg-primary px-5 text-primary-foreground hover:bg-primary-hover">
            <Link href="/">
              <ArrowLeft className="size-4" /> Back to home
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-xl border-brand-border-mint text-brand-ink hover:bg-brand-green-softer"
          >
            <Link href="/listings">
              <Compass className="size-4" /> Browse listings
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
