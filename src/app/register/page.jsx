"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { useSession } from "@/components/auth/session-provider.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Eye, EyeOff } from "lucide-react";
import { Label } from "@/components/ui/label.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import { GoogleAuthButton } from "@/components/ui/google-auth-button.jsx";
import { GitHubAuthButton } from "@/components/ui/github-auth-button.jsx";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group.jsx";
import { buildRegistrationPayload } from "@/lib/registration.js";

const registerSchema = z
  .object({
    accountType: z.enum(["buy", "sell"]),
    name: z.string().min(1, "Name is required."),
    email: z.string().email("Enter a valid email address."),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters.")
      .regex(/[A-Z]/, "Include one uppercase letter.")
      .regex(/[a-z]/, "Include one lowercase letter."),
    confirmPassword: z.string().min(1, "Confirm your password."),
    businessName: z.string().trim().default(""),
    businessDescription: z.string().trim().default(""),
    nidOrDocument: z.string().trim().default(""),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .superRefine((values, context) => {
    if (values.accountType !== "sell") return;
    const fields = [
      ["businessName", values.businessName, 2, 120, "Business name"],
      ["businessDescription", values.businessDescription, 10, 2000, "Business description"],
      ["nidOrDocument", values.nidOrDocument, 3, 120, "NID or document"],
    ];
    for (const [path, value, min, max, label] of fields) {
      if (value.length < min) {
        context.addIssue({ code: "custom", path: [path], message: `${label} must be at least ${min} characters.` });
      } else if (value.length > max) {
        context.addIssue({ code: "custom", path: [path], message: `${label} must be ${max} characters or fewer.` });
      }
    }
  });

export default function RegisterPage() {
  const { register, status } = useSession();
  const router = useRouter();
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      accountType: "buy",
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      businessName: "",
      businessDescription: "",
      nidOrDocument: "",
    },
  });

  useEffect(() => {
    if (status === "authenticated" && !success) router.replace("/dashboard");
  }, [status, success, router]);

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => router.replace("/dashboard"), 1500);
    return () => clearTimeout(timer);
  }, [success, router]);

  const onSubmit = async (values) => {
    try {
      await register(buildRegistrationPayload(values));
      const message =
        values.accountType === "sell"
          ? "Seller application submitted. Awaiting admin approval."
          : "Account created successfully.";
      setSuccess(message);
      toast.success(message);
      form.reset();
    } catch (error) {
      toast.error(error.message || "Unable to register.");
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-md"
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Create your account</CardTitle>
            <CardDescription>Choose how you want to use Bechedaw.com</CardDescription>
          </CardHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="accountType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account type</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="grid grid-cols-2 gap-3"
                        >
                          {[
                            { value: "buy", label: "Buy" },
                            { value: "sell", label: "Sell" },
                          ].map((option) => (
                            <Label
                              key={option.value}
                              htmlFor={`account-type-${option.value}`}
                              className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm font-normal has-checked:border-primary has-checked:bg-accent-soft"
                            >
                              <RadioGroupItem
                                value={option.value}
                                id={`account-type-${option.value}`}
                              />
                              {option.label}
                            </Label>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormDescription>
                        Sellers are reviewed by an admin before listing.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {form.watch("accountType") === "sell" ? (
                  <div className="space-y-4 rounded-lg border p-4">
                    <p className="text-sm font-medium">Seller application details</p>
                    <FormField
                      control={form.control}
                      name="businessName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business name</FormLabel>
                          <FormControl><Input autoComplete="organization" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="businessDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>What do you plan to sell?</FormLabel>
                          <FormControl><Textarea rows={3} maxLength={2000} {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="nidOrDocument"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>NID or business document</FormLabel>
                          <FormControl><Input autoComplete="off" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ) : null}

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input autoComplete="name" {...field} />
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
                        <Input type="email" autoComplete="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            {...field}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormDescription>
                        At least 6 characters with upper and lowercase letters.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showConfirm ? "text" : "password"}
                            autoComplete="new-password"
                            {...field}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                            aria-label={showConfirm ? "Hide password" : "Show password"}
                          >
                            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {success && <Badge variant="secondary">{success}</Badge>}
              </CardContent>

              <CardFooter className="flex-col gap-4 pt-6">
                <Button type="submit" className="w-full hover:bg-brand-cream/80 hover:text-primary" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting
                    ? "Creating account..."
                    : form.watch("accountType") === "sell"
                      ? "Apply to sell"
                      : "Create account"}
                </Button>
                
                <p className="text-sm text-muted-foreground text-center">
                  <span className="relative flex items-center">
                    <span className="relative z-10 px-2">Or</span>
                  </span>
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 justify-center w-full">
                  <GoogleAuthButton />
                  <GitHubAuthButton />
                </div>
                <p className="text-sm text-muted-foreground">
                  Already registered?{" "}
                  <Link href="/login" className="font-medium text-foreground underline hover:text-primary">
                    Login
                  </Link>
                </p>
              </CardFooter>
            </form>
          </Form>
        </Card>
      </motion.div>
    </main>
  );
}
