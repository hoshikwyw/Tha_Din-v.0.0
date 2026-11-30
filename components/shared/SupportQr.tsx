"use client";

import { Download, QrCode, X } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";

/**
 * The support QR code: a small preview that opens full size.
 *
 * Two situations have to work. Someone at a computer scans the screen with
 * their phone, so the code must be large and crisp. Someone already on their
 * phone cannot scan their own screen, so they need to save the picture and
 * open it from their payment app — hence the Save button.
 *
 * Plain <img>, not next/image: the optimiser may re-compress the picture, and
 * a QR code that has been softened can stop scanning.
 */
const SupportQr = ({ src, caption }: { src: string; caption?: string | null }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        className="support-qr_thumb group"
        onClick={() => dialogRef.current?.showModal()}
        aria-label="Show the support QR code full size"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="support-qr_img" loading="lazy" />
        <span className="support-qr_hint">
          <QrCode className="size-3.5" aria-hidden="true" />
          Tap to enlarge
        </span>
      </button>

      <dialog
        ref={dialogRef}
        className="confirm-dialog support-qr_dialog"
        aria-labelledby="support-qr-title"
        // A click on the dimmed area around the dialog closes it.
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="support-qr-title" className="confirm-dialog_title">
              Scan to support
            </h2>
            <p className="confirm-dialog_text">
              Open your payment app and scan this code. On this phone already?
              Save the picture and open it from the app.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mr-2 -mt-2 shrink-0"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        {/* White behind the code in both themes: QR readers expect dark
            modules on a light background. */}
        <div className="support-qr_frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Payment QR code" className="h-auto w-full" />
        </div>

        {caption && <p className="mt-3 text-center text-sm font-semibold text-black">{caption}</p>}

        <div className="confirm-dialog_actions">
          <Button asChild variant="outline">
            <a href={`${src}${src.includes("?") ? "&" : "?"}dl=support-qr.png`} download="support-qr.png">
              <Download aria-hidden="true" />
              Save picture
            </a>
          </Button>
        </div>
      </dialog>
    </>
  );
};

export default SupportQr;
