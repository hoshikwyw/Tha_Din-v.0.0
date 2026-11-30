"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { useFormFeedback } from "@/hooks/use-form-feedback";
import { deleteNews } from "@/lib/actions";

/**
 * Delete a story, behind the shared confirmation dialog.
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

      <ConfirmDialog
        dialogRef={dialogRef}
        id="delete-story"
        title="Delete this story?"
        confirmLabel="Delete story"
        busyLabel="Deleting…"
        busy={isDeleting}
        onConfirm={handleDelete}
      >
        <strong className="font-semibold text-black">{title}</strong> will be removed
        for every reader. This cannot be undone.
      </ConfirmDialog>
    </>
  );
};

export default DeleteStoryButton;
