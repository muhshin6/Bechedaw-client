import { ContactForm } from "@/components/contact/contact-form.jsx";

export const metadata = {
  title: "Contact Us | Bechedaw",
  description:
    "Get in touch with the Bechedaw.com team — questions about orders, listings, or your account.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <ContactForm />
    </main>
  );
}
