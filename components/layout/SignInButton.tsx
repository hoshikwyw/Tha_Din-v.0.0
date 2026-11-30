"use client";

import { Github } from "lucide-react";
import { signIn } from "next-auth/react";
import { useState } from "react";

import { Spinner } from "@/components/ui/spinner";
import { SIGN_IN_FLAG, useFormFeedback } from "@/hooks/use-form-feedback";

/**
 * Only the site's owner ever signs in, so this lives in the footer as a quiet
 * text link rather than as the brightest button in the navbar.
 */
const SignInButton = () => {
  const [isPending, setIsPending] = useState(false);
  const { notifyPending } = useFormFeedback();

  return (
    <button
      type="button"
      className="footer-link inline-flex items-center gap-1.5 disabled:opacity-60"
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
        <Github className="size-3.5" aria-hidden="true" />
      )}
      {isPending ? "Signing in…" : "Sign in"}
    </button>
  );
};

export default SignInButton;
