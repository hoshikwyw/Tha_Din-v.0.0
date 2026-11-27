"use client";

import { Github } from "lucide-react";
import { signIn } from "next-auth/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const SignInButton = () => {
  const [isPending, setIsPending] = useState(false);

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
