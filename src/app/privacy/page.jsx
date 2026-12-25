import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";

export const metadata = {
  title: "Privacy Policy | Bechedaw",
  description: "Privacy policy for the Bechedaw.com community marketplace.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-brand-ink">Privacy Policy</CardTitle>
          <CardDescription>
            How Bechedaw.com handles your account and marketplace information.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-6 text-muted-foreground">
          <p>
            We use account details, listing content, and order information to operate the
            marketplace, connect buyers with sellers, and keep the community safe.
          </p>
          <p>
            Full privacy details will be published here. For questions, reach out on our{" "}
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
