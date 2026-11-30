"use client";

import type { ReactNode, RefObject } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/**
 * "Are you sure?" for anything permanent. One click must never be enough to
 * delete something.
 *
 * It is a native <dialog>: opening it with `dialogRef.current.showModal()`
 * gives focus trapping, Escape-to-close and an inert page behind it without
 * any extra library. The caller owns the ref and the request.
 */
const ConfirmDialog = ({
  dialogRef,
  id,
  title,
  children,
  confirmLabel,
  busyLabel,
  busy,
  onConfirm,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  /** Unique per dialog on the page; used to label it for screen readers. */
  id: string;
  title: string;
  /** What will happen, in a sentence. */
  children: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  onConfirm: () => void;
}) => (
  <dialog
    ref={dialogRef}
    className="confirm-dialog"
    aria-labelledby={`${id}-title`}
    aria-describedby={`${id}-desc`}
    // Escape must not close it mid-request and strand the result.
    onCancel={(event) => {
      if (busy) event.preventDefault();
    }}
  >
    <h2 id={`${id}-title`} className="confirm-dialog_title">
      {title}
    </h2>
    <p id={`${id}-desc`} className="confirm-dialog_text">
      {children}
    </p>
    <div className="confirm-dialog_actions">
      {/* Cancel is first in the dialog, so it takes focus when the dialog
          opens and Enter is the safe choice. */}
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => dialogRef.current?.close()}
      >
        Cancel
      </Button>
      <Button
        type="button"
        variant="destructive"
        disabled={busy}
        aria-busy={busy}
        onClick={onConfirm}
      >
        {busy ? <Spinner /> : <Trash2 aria-hidden="true" />}
        {busy ? busyLabel : confirmLabel}
      </Button>
    </div>
  </dialog>
);

export default ConfirmDialog;
