import Link from "next/link";
import { ArrowLeft, Home, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";

export const metadata = {
  title: "Unauthorized | Bechedaw",
  description: "You do not have permission to access this page on Bechedaw.com.",
};

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex max-w-lg flex-col items-center text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-brand-green-soft text-brand-green">
          <ShieldAlert className="size-8 stroke-[1.75]" />
        </div>
        <p className="mt-6 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          403 &middot; Unauthorized access
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-brand-ink sm:text-4xl">
          You don&apos;t have access to this page
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
          Your account doesn&apos;t have permission to view this area, or access has been
          restricted. If you think this is a mistake, reach out to the Bechedaw team.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="h-11 rounded-xl bg-primary px-5 text-primary-foreground hover:bg-primary-hover">
            <Link href="/dashboard">
              <ArrowLeft className="size-4" /> Go to dashboard
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-xl border-brand-border-mint text-brand-ink hover:bg-brand-green-softer"
          >
            <Link href="/">
              <Home className="size-4" /> Back to home
            </Link>
          </Button>
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Need help?{" "}
          <Link href="/contact" className="font-medium text-brand-green hover:underline">
            Contact us
          </Link>
        </p>
      </div>
    </main>
  );
}
