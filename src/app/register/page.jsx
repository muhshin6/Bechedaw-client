"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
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
import { GitHubAuthButton } from "@/components/ui/github-auth-button.jsx";
import { GoogleAuthButton } from "@/components/ui/google-auth-button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import ProSignInAnimation from "@/components/ui/pro-sign-in-animation.jsx";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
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
        context.addIssue({
          code: "custom",
          path: [path],
          message: `${label} must be at least ${min} characters.`,
        });
      } else if (value.length > max) {
        context.addIssue({
          code: "custom",
          path: [path],
          message: `${label} must be ${max} characters or fewer.`,
        });
      }
    }
  });

const inputClass =
  "h-10 border-[#8C7F73]/35 bg-[#F3EBDD]/35 text-[#1E1411] placeholder:text-[#8C7F73]/80 focus-visible:border-[#FF6A2B] focus-visible:ring-[#FF6A2B]/30";

export default function RegisterPage() {
  const { register, status } = useSession();
  const router = useRouter();
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [hoveringSubmit, setHoveringSubmit] = useState(false);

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

  const isSeller = form.watch("accountType") === "sell";

  return (
    <ProSignInAnimation
      hovering={hoveringSubmit}
      className="bg-[#F3EBDD] text-[#1E1411]"
    >
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="w-full max-w-[480px] space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="text-center"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-[#8C7F73]/30 bg-[#F3EBDD]/85 px-3.5 py-1.5 text-xs font-semibold tracking-[0.16em] text-[#1E1411] uppercase shadow-xs backdrop-blur-sm transition-colors hover:border-[#FF6A2B]/60"
            >
              <ShoppingBag className="size-3.5 text-[#FF6A2B]" />
              Bechedaw.com
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.06, ease: "easeOut" }}
          >
            <Card className="border-[#8C7F73]/25 bg-white/92 text-[#1E1411] shadow-[0_24px_60px_-20px_rgba(30,20,17,0.2)] backdrop-blur-md">
              <CardHeader className="space-y-1.5 pb-2 text-center">
                <CardTitle className="text-2xl font-bold tracking-tight text-[#1E1411] sm:text-3xl">
                  Create your account
                </CardTitle>
                <CardDescription className="text-sm text-[#8C7F73]">
                  Choose how you want to buy and sell on Bechedaw.com.
                </CardDescription>
              </CardHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
                  <CardContent className="space-y-4 pt-2">
                    <FormField
                      control={form.control}
                      name="accountType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                            Account type
                          </FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              value={field.value}
                              className="grid grid-cols-2 gap-3"
                            >
                              {[
                                { value: "buy", label: "Buy", icon: ShoppingBag },
                                { value: "sell", label: "Sell", icon: Store },
                              ].map((option) => {
                                const Icon = option.icon;
                                return (
                                  <Label
                                    key={option.value}
                                    htmlFor={`account-type-${option.value}`}
                                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#8C7F73]/35 bg-[#F3EBDD]/35 px-4 py-3 text-sm font-medium text-[#1E1411] transition-colors hover:border-[#FF6A2B]/60 has-checked:border-[#FF6A2B] has-checked:bg-[#FF6A2B]/12"
                                  >
                                    <RadioGroupItem
                                      value={option.value}
                                      id={`account-type-${option.value}`}
                                    />
                                    <Icon className="size-4 text-[#FF6A2B]" />
                                    {option.label}
                                  </Label>
                                );
                              })}
                            </RadioGroup>
                          </FormControl>
                          <FormDescription className="text-xs text-[#8C7F73]">
                            Sellers are reviewed by an admin before listing.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {isSeller ? (
                      <div className="space-y-4 rounded-lg border border-[#8C7F73]/30 bg-[#F3EBDD]/40 p-4">
                        <p className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                          Seller application details
                        </p>
                        <FormField
                          control={form.control}
                          name="businessName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                                Business name
                              </FormLabel>
                              <FormControl>
                                <Input
                                  autoComplete="organization"
                                  placeholder="Your shop or brand name"
                                  className={inputClass}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="businessDescription"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                                What do you plan to sell?
                              </FormLabel>
                              <FormControl>
                                <Textarea
                                  rows={3}
                                  maxLength={2000}
                                  placeholder="Describe the products you plan to list..."
                                  className="border-[#8C7F73]/35 bg-[#F3EBDD]/35 text-[#1E1411] placeholder:text-[#8C7F73]/80 focus-visible:border-[#FF6A2B] focus-visible:ring-[#FF6A2B]/30"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="nidOrDocument"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                                NID or business document
                              </FormLabel>
                              <FormControl>
                                <Input
                                  autoComplete="off"
                                  placeholder="Document reference number"
                                  className={inputClass}
                                  {...field}
                                />
                              </FormControl>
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
                          <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                            Name
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8C7F73]" />
                              <Input
                                autoComplete="name"
                                placeholder="Your full name"
                                className={`${inputClass} pl-9`}
                                {...field}
                              />
                            </div>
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
                          <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                            Email
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8C7F73]" />
                              <Input
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                className={`${inputClass} pl-9`}
                                {...field}
                              />
                            </div>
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
                          <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                            Password
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8C7F73]" />
                              <Input
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                placeholder="Create a password"
                                className={`${inputClass} pr-10 pl-9`}
                                {...field}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8C7F73] transition-colors hover:text-[#1E1411]"
                                aria-label={
                                  showPassword ? "Hide password" : "Show password"
                                }
                              >
                                {showPassword ? (
                                  <EyeOff className="size-4" />
                                ) : (
                                  <Eye className="size-4" />
                                )}
                              </button>
                            </div>
                          </FormControl>
                          <FormDescription className="text-xs text-[#8C7F73]">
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
                          <FormLabel className="text-xs font-semibold tracking-wide text-[#1E1411] uppercase">
                            Confirm password
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8C7F73]" />
                              <Input
                                type={showConfirm ? "text" : "password"}
                                autoComplete="new-password"
                                placeholder="Repeat your password"
                                className={`${inputClass} pr-10 pl-9`}
                                {...field}
                              />
                              <button
                                type="button"
                                onClick={() => setShowConfirm((v) => !v)}
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8C7F73] transition-colors hover:text-[#1E1411]"
                                aria-label={
                                  showConfirm ? "Hide password" : "Show password"
                                }
                              >
                                {showConfirm ? (
                                  <EyeOff className="size-4" />
                                ) : (
                                  <Eye className="size-4" />
                                )}
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {success ? (
                      <Badge
                        variant="secondary"
                        className="w-full justify-center bg-[#F3EBDD] py-1.5 text-[#1E1411]"
                      >
                        {success}
                      </Badge>
                    ) : null}

                    <Button
                      type="submit"
                      onPointerEnter={() => setHoveringSubmit(true)}
                      onPointerLeave={() => setHoveringSubmit(false)}
                      onFocus={() => setHoveringSubmit(true)}
                      onBlur={() => setHoveringSubmit(false)}
                      className="mt-1 h-10 w-full bg-[#FF6A2B] font-semibold text-[#1E1411] shadow-xs transition-colors hover:bg-[#e8541b] focus-visible:ring-[#FF6A2B]/40"
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting ? (
                        "Creating account..."
                      ) : (
                        <>
                          {isSeller ? "Apply to sell" : "Create account"}
                          <ArrowRight className="size-4" />
                        </>
                      )}
                    </Button>
                  </CardContent>
                </form>
              </Form>

              <CardFooter className="flex flex-col gap-4 pt-2">
                <div className="relative flex w-full items-center">
                  <div className="h-px flex-1 bg-[#8C7F73]/25" />
                  <span className="px-3 text-xs font-medium tracking-wider text-[#8C7F73] uppercase">
                    Or continue with
                  </span>
                  <div className="h-px flex-1 bg-[#8C7F73]/25" />
                </div>

                <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <GoogleAuthButton className="h-10 w-full border-[#8C7F73]/35 bg-[#F3EBDD]/40 text-xs text-[#1E1411] hover:border-[#FF6A2B]/50 hover:bg-[#F3EBDD]/80 sm:text-sm" />
                  <GitHubAuthButton className="h-10 w-full border-[#8C7F73]/35 bg-[#F3EBDD]/40 text-xs text-[#1E1411] hover:border-[#FF6A2B]/50 hover:bg-[#F3EBDD]/80 sm:text-sm" />
                </div>

                <p className="text-center text-sm text-[#8C7F73]">
                  Already registered?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-[#1E1411] underline decoration-[#FF6A2B]/70 underline-offset-4 transition-colors hover:text-[#FF6A2B]"
                  >
                    Sign in
                  </Link>
                </p>
              </CardFooter>
            </Card>
          </motion.div>
        </div>
      </main>
    </ProSignInAnimation>
  );
}
