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
import { dashboardPathForRole } from "@/lib/dashboard-routing.js";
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
import { Input } from "@/components/ui/input.jsx";
import { Eye, EyeOff } from "lucide-react";
import { GoogleAuthButton } from "@/components/ui/google-auth-button.jsx";
import { GitHubAuthButton } from "@/components/ui/github-auth-button.jsx";


const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const roleDestination = (role) => dashboardPathForRole(role) || "/dashboard";

export default function LoginPage() {
  const { login, user, status } = useSession();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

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
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-md"
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in to your Bechedaw.com account.</CardDescription>
          </CardHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" autoComplete="email" placeholder="you@example.com" {...field} />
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
                            autoComplete="current-password"
                            placeholder="Your password"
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
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="flex flex-col gap-4 pt-6">
               
                <Button type="submit" className="w-full hover:bg-brand-cream/80 hover:text-primary" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Signing in..." : "Sign in"}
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
                  No account?{" "}
                  <Link href="/register" className="font-medium text-foreground underline hover:text-primary">
                    Register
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
