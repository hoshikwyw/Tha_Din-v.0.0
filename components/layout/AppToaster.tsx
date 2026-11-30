"use client";

import { Toaster, toast } from "@yusufceng1z/ding-react";
import { useEffect } from "react";

import { SIGN_IN_FLAG } from "@/hooks/use-form-feedback";

/**
 * Mounts Ding's toaster once for the whole site, and handles the two things
 * it cannot know by itself.
 *
 * 1. Theme. The site's dark mode is a `.dark` class on <html> that the visitor
 *    can flip independently of their OS setting, so "system" would get it
 *    wrong. The class is watched and mirrored into Ding.
 *
 * 2. The result of a sign-in. Signing in leaves the site for GitHub and comes
 *    back with a full page load, so the button that started it is long gone.
 *    It leaves a flag in sessionStorage; this reads it on the way back and
 *    reports how it went.
 */
const AppToaster = ({ signedIn }: { signedIn: boolean }) => {
  useEffect(() => {
    const root = document.documentElement;
    const sync = () =>
      toast.configure({ theme: root.classList.contains("dark") ? "dark" : "light" });

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let pending = false;
    try {
      pending = sessionStorage.getItem(SIGN_IN_FLAG) === "1";
      sessionStorage.removeItem(SIGN_IN_FLAG);
    } catch {
      // Storage blocked — there is simply no confirmation toast.
    }
    if (!pending) return;

    if (signedIn) toast.success("Signed in");
    else toast.error("Sign-in was not completed", { duration: 8000 });
  }, [signedIn]);

  return <Toaster position="bottom-right" />;
};

export default AppToaster;
