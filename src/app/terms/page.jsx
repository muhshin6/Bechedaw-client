import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";

export const metadata = {
  title: "Terms | Bechedaw",
  description: "Terms of service for the Bechedaw.com community marketplace.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-brand-ink">Terms of Service</CardTitle>
          <CardDescription>
            Guidelines for buying and selling on Bechedaw.com.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-6 text-muted-foreground">
          <p>
            Bechedaw.com connects buyers and sellers in a community marketplace for pre-loved
            items. Listings are reviewed before publication, and members are expected to describe
            items honestly and complete transactions respectfully.
          </p>
          <p>
            Full terms of service will be published here. For questions, reach out on our{" "}
            <Link href="/contact" className="font-medium text-brand-ink hover:text-brand-orange hover:underline">
              Contact
            </Link>{" "}
            section.
          </p>
          <Button asChild variant="outline" className="mt-2">
            <Link href="/">
              <ArrowLeft className="size-4" /> Back to home
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
