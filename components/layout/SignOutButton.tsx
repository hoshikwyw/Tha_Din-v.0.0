"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useFormFeedback } from "@/hooks/use-form-feedback";

/**
 * Signing out used to be a bare server-action form: click, a pause, then the
 * page quietly changed. This shows the request is in flight and confirms it.
 */
const SignOutButton = () => {
  const [isPending, setIsPending] = useState(false);
  const { notifyPending, notifySuccess, notifyError } = useFormFeedback();
  const router = useRouter();

  const handleClick = async () => {
    setIsPending(true);
    const pendingId = notifyPending("Signing out…");

    try {
      // `redirect: false` keeps the page alive so the toast can resolve; the
      // refresh below re-renders the navbar and any admin-only content.
      await signOut({ redirect: false });
      notifySuccess("Signed out", pendingId);
      router.push("/");
      router.refresh();
    } catch {
      notifyError("Could not sign out", "Please try again.", pendingId);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-busy={isPending}
      className="nav-link hover:!text-destructive disabled:opacity-60"
    >
      <LogOut className="size-5 sm:hidden" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">Log out</span>
    </button>
  );
};

export default SignOutButton;
