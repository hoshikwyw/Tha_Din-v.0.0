"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useFormFeedback } from "@/hooks/use-form-feedback";
import { deleteNews } from "@/lib/actions";

/**
 * Delete with a confirmation step. Deleting is permanent, so one click must
 * never be enough.
 *
 * The confirmation is a native <dialog>: `showModal()` gives focus trapping,
 * Escape-to-close and an inert page behind it without any extra library.
 */
const DeleteStoryButton = ({ id, title }: { id: string; title: string }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notifyPending, notifySuccess, notifyError } = useFormFeedback();
  const router = useRouter();

  const handleDelete = async () => {
    setIsDeleting(true);
    const pendingId = notifyPending("Deleting story…");

    try {
      const result = await deleteNews(id);

      if (result.status === "SUCCESS") {
        notifySuccess("Story deleted", pendingId);
        dialogRef.current?.close();
        // `replace`, not `push`: Back should not return to a deleted story.
        router.replace("/");
        router.refresh();
        return;
      }

      notifyError("Could not delete this story", result.error || undefined, pendingId);
    } catch {
      notifyError("Could not delete this story", "Check your connection and try again.", pendingId);
    }

    setIsDeleting(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-destructive hover:text-destructive"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Trash2 aria-hidden="true" />
        Delete
      </Button>

      <dialog
        ref={dialogRef}
        className="confirm-dialog"
        aria-labelledby="delete-story-title"
        aria-describedby="delete-story-desc"
        // Escape must not close it mid-request and strand the result.
        onCancel={(event) => {
          if (isDeleting) event.preventDefault();
        }}
      >
        <h2 id="delete-story-title" className="confirm-dialog_title">
          Delete this story?
        </h2>
        <p id="delete-story-desc" className="confirm-dialog_text">
          <strong className="font-semibold text-black">{title}</strong> will be removed
          for every reader. This cannot be undone.
        </p>
        <div className="confirm-dialog_actions">
          {/* Cancel comes first and takes focus, so Enter is the safe choice. */}
          <Button
            type="button"
            variant="outline"
            autoFocus
            disabled={isDeleting}
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            aria-busy={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? <Spinner /> : <Trash2 aria-hidden="true" />}
            {isDeleting ? "Deleting…" : "Delete story"}
          </Button>
        </div>
      </dialog>
    </>
  );
};

export default DeleteStoryButton;
