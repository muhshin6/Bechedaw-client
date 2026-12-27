"use client";

import { useState } from "react";
import { SiGithub } from "@icons-pack/react-simple-icons";
import { Button } from "@/components/ui/button.jsx";
import { authClient } from "@/lib/authClient.js";
import { toast } from "sonner";

export function GitHubAuthButton({ className }) {
  const [loading, setLoading] = useState(false);

  const handleGitHubSignIn = async () => {
    setLoading(true);
    try {
      await authClient.signIn.social({
        provider: "github",
        callbackURL: `${window.location.origin}/dashboard`,
      });
    } catch (error) {
      if (error?.message && /cancel|closed|user abort/i.test(error.message)) {
        toast.error("GitHub sign-in was cancelled.");
      } else {
        toast.error(error?.message || "Unable to sign in with GitHub.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleGitHubSignIn}
      disabled={loading}
      className={className}
      variant="outline"
    >
      <SiGithub className="size-4 shrink-0" />
      {loading ? "Signing in with GitHub..." : "Continue with GitHub"}
    </Button>
  );
}
