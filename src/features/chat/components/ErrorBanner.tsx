"use client";

import { X } from "lucide-react";
import React from "react";
import type { ChatError } from "../types";

interface ErrorBannerProps {
  error: ChatError;
  onDismiss: () => void;
}

export function ErrorBanner({ error, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="animate-bubble-in mt-3 flex flex-col gap-2 rounded-card border border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] px-3.5 py-2.5 text-[13.5px] text-[var(--ink-primary)]"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="leading-snug font-medium text-[var(--accent-warm)]">
          {error.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso de error"
          className="flex size-6 shrink-0 items-center justify-center rounded-pill text-[var(--ink-muted)] transition-colors hover:bg-black/10"
        >
          <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {error.retryable && (
        <div>
          <button
            type="button"
            onClick={error.retry}
            className="rounded-control bg-[var(--accent-warm)] px-3 py-1 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-warm)]"
          >
            Reintentar
          </button>
        </div>
      )}
    </div>
  );
}
