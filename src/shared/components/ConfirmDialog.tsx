"use client";

import React, { useEffect, useId, useRef } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Aceptar",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onConfirmRef = useRef(onConfirm);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
    onCancelRef.current = onCancel;
  }, [onConfirm, onCancel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const choice = dialog.returnValue;
      // Reset returnValue so Esc or future dismissals never leak a stale value
      dialog.returnValue = "";
      if (choice === "confirm") {
        onConfirmRef.current();
      } else {
        onCancelRef.current();
      }
    };

    dialog.addEventListener("close", handleClose);

    // Light-dismiss fallback for browsers without native closedby support (e.g. Safari)
    let removeLightDismiss: (() => void) | undefined;
    if (
      typeof HTMLDialogElement !== "undefined" &&
      !("closedBy" in HTMLDialogElement.prototype)
    ) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };

      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close("");
        }
        pressedOutside = false;
      };

      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);

      removeLightDismiss = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      removeLightDismiss?.();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="confirm-dialog m-auto w-[min(340px,calc(100vw-2rem))] rounded-bubble border border-[var(--border-hairline)] bg-[var(--surface-chrome)] p-5 text-[var(--ink-primary)] shadow-[0_24px_60px_-16px_rgba(20,25,22,0.35)]"
    >
      <h1
        id={titleId}
        className="font-serif text-[20px] font-medium leading-snug text-[var(--ink-primary)]"
      >
        {title}
      </h1>

      <p
        id={descId}
        className="mt-2 text-[14px] leading-relaxed text-[var(--ink-secondary)]"
      >
        {description}
      </p>

      <form
        method="dialog"
        className="mt-5 flex items-center justify-end gap-2.5"
      >
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="btn-press min-h-9 rounded-control border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2 text-[13.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className="btn-press min-h-9 rounded-control bg-[var(--accent-bot)] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
