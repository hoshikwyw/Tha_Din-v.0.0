"use client";

import { Github } from "lucide-react";
import { signIn } from "next-auth/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { SIGN_IN_FLAG, useFormFeedback } from "@/hooks/use-form-feedback";

const SignInButton = () => {
  const [isPending, setIsPending] = useState(false);
  const { notifyPending } = useFormFeedback();

  return (
    <Button
      type="button"
      size="sm"
      disabled={isPending}
      aria-busy={isPending}
      onClick={() => {
        // The OAuth redirect can take a moment; without feedback the button
        // looked dead and invited repeat clicks.
        setIsPending(true);
        notifyPending("Redirecting to GitHub…");
        try {
          // Read back by AppToaster after the redirect, to confirm the result.
          sessionStorage.setItem(SIGN_IN_FLAG, "1");
        } catch {
          // Storage blocked — sign-in still works, just without the confirmation.
        }
        signIn("github", { callbackUrl: "/" });
      }}
    >
      {isPending ? (
        <Spinner />
      ) : (
        <Github className="size-4" aria-hidden="true" />
      )}
      {isPending ? "Signing in…" : "Login"}
    </Button>
  );
};

export default SignInButton;
