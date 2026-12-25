"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Mail, MapPin, Phone, Send } from "lucide-react";
import { useSession } from "@/components/auth/session-provider.jsx";
import { sendContactMessage } from "@/lib/contact.js";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z.string().email("Enter a valid email address."),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(5000, "Message must be 5000 characters or fewer."),
});

const contactDetails = [
  { icon: Mail, label: "contact@bechedaw.com", href: "mailto:contact@bechedaw.com" },
  { icon: Phone, label: "+880 1700-000000", href: "tel:+8801700000000" },
  { icon: MapPin, label: "Rajshahi, Dhaka, Bangladesh" },
];

export function ContactForm() {
  const { user, status } = useSession();

  const form = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", message: "" },
  });

  // Prefill once the session resolves so logged-in users can skip typing.
  useEffect(() => {
    if (status !== "authenticated" || !user) return;
    const { name, email } = form.getValues();
    form.reset({
      name: name || user.name || "",
      email: email || user.email || "",
      message: form.getValues("message"),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, user?.name, user?.email]);

  const onSubmit = async (values) => {
    try {
      await sendContactMessage(values);
      toast.success("Message sent!", {
        description: "Thanks for reaching out. We will get back to you soon.",
      });
      form.reset({ name: values.name, email: values.email, message: "" });
    } catch (error) {
      toast.error("Could not send message", {
        description: error.message || "Please try again later.",
      });
    }
  };

  const submitting = form.formState.isSubmitting;

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.05 }}
        className="lg:col-span-2"
      >
        <Card>
          <CardHeader>
            <CardTitle>Send a message</CardTitle>
            <CardDescription>
              Fill in the form below and press &ldquo;Send Message&rdquo;.
            </CardDescription>
          </CardHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input
                            autoComplete="name"
                            placeholder="Your full name"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Message</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={6}
                          placeholder="Write your message here..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="size-4" /> Send Message
                    </>
                  )}
                </Button>
              </CardContent>
            </form>
          </Form>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.05 }}
        className="space-y-6"
      >
        <div className="bg-white shadow-sm border rounded-lg p-4 space-y-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-brand-ink">Contact us</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Have a question about an order, a listing, or your account? Send us a
              message and the Bechedaw team will reply by email.
            </p>
          </div>

          <ul className="space-y-4">
            {contactDetails.map(({ icon: Icon, label, href }) => {
              const content = (
                <span className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="grid size-9 place-items-center rounded-full border border-gray-400 text-brand-orange">
                    <Icon className="size-4" />
                  </span>
                  {label}
                </span>
              );
              return (
                <li key={label}>
                  {href ? (
                    <a href={href} className="transition-colors hover:text-brand-orange">
                      {content}
                    </a>
                  ) : (
                    content
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </motion.div>
    </div>
  );
}
