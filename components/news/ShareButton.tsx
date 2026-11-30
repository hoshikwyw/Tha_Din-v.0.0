"use client";

import { Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFormFeedback } from "@/hooks/use-form-feedback";

/**
 * Share the current story.
 *
 * On a phone this opens the system share sheet (messages, social apps…). Where
 * that does not exist — most desktop browsers — it copies the link and says so.
 */
const ShareButton = ({ title }: { title: string }) => {
  const { notifySuccess, notifyError } = useFormFeedback();

  const handleShare = async () => {
    const url = window.location.href;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
      } catch {
        // The reader closed the share sheet. Nothing to report.
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      notifySuccess("Link copied");
    } catch {
      notifyError("Could not copy the link", "Copy it from the address bar instead.");
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={handleShare}>
      <Share2 aria-hidden="true" />
      Share
    </Button>
  );
};

export default ShareButton;
