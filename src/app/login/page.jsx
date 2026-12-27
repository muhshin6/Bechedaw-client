"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { useSession } from "@/components/auth/session-provider.jsx";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form.jsx";
import { GitHubAuthButton } from "@/components/ui/github-auth-button.jsx";
import { GoogleAuthButton } from "@/components/ui/google-auth-button.jsx";
import { Input } from "@/components/ui/input.jsx";
import ProSignInAnimation from "@/components/ui/pro-sign-in-animation.jsx";
import { dashboardPathForRole } from "@/lib/dashboard-routing.js";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const roleDestination = (role) => dashboardPathForRole(role) || "/dashboard";

export default function LoginPage() {
  const { login, user, status } = useSession();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [hoveringSignIn, setHoveringSignIn] = useState(false);

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(roleDestination(user?.role));
    }
  }, [status, user?.role, router]);

  const onSubmit = async (values) => {
    try {
      const result = await login(values);

      toast.success("Signed in successfully.");
      router.replace(roleDestination(result?.user?.role));
    } catch (error) {
      toast.error(error.message || "Unable to sign in.");
    }
  };

  return (
    <ProSignInAnimation
      hovering={hoveringSignIn}
      className="bg-[#F3EBDD] text-[#1E1411]"
    >
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="w-full max-w-[460px] space-y-5">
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
                  Welcome back
                </CardTitle>
                <CardDescription className="text-sm text-[#8C7F73]">
                  Sign in to continue buying and selling in your community.
                </CardDescription>
              </CardHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
                  <CardContent className="space-y-4 pt-2">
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
                                className="h-10 border-[#8C7F73]/35 bg-[#F3EBDD]/35 pl-9 text-[#1E1411] placeholder:text-[#8C7F73]/80 focus-visible:border-[#FF6A2B] focus-visible:ring-[#FF6A2B]/30"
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
                                autoComplete="current-password"
                                placeholder="Your password"
                                className="h-10 border-[#8C7F73]/35 bg-[#F3EBDD]/35 pr-10 pl-9 text-[#1E1411] placeholder:text-[#8C7F73]/80 focus-visible:border-[#FF6A2B] focus-visible:ring-[#FF6A2B]/30"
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
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      onPointerEnter={() => setHoveringSignIn(true)}
                      onPointerLeave={() => setHoveringSignIn(false)}
                      onFocus={() => setHoveringSignIn(true)}
                      onBlur={() => setHoveringSignIn(false)}
                      className="mt-1 h-10 w-full bg-[#FF6A2B] font-semibold text-[#1E1411] shadow-xs transition-colors hover:bg-[#e8541b] focus-visible:ring-[#FF6A2B]/40"
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting ? (
                        "Signing in..."
                      ) : (
                        <>
                          Sign in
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
                  New to Bechedaw?{" "}
                  <Link
                    href="/register"
                    className="font-semibold text-[#1E1411] underline decoration-[#FF6A2B]/70 underline-offset-4 transition-colors hover:text-[#FF6A2B]"
                  >
                    Create an account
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
