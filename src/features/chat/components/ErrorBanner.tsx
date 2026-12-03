"use client";

import { Mic, X } from "lucide-react";
import React from "react";
import type { ChatError } from "../types";

interface ErrorBannerProps {
  error: ChatError;
  onDismiss: () => void;
  onStartRecording?: () => void;
}

export function ErrorBanner({
  error,
  onDismiss,
  onStartRecording,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="animate-bubble-in mt-3 flex flex-col gap-2 rounded-card border border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] px-3.5 py-3 text-[15px] text-[var(--ink-primary)]"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="leading-snug font-medium text-[var(--accent-warm)]">
          {error.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso de error"
          className="flex size-7 shrink-0 items-center justify-center rounded-pill text-[var(--ink-muted)] transition-colors hover:bg-black/10"
        >
          <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {(error.retryable || (error.suggestReRecord && onStartRecording)) && (
        <div className="flex flex-wrap items-center gap-2">
          {error.retryable && (
            <button
              type="button"
              onClick={error.retry}
              className="btn-press rounded-control bg-[var(--accent-warm)] px-3.5 py-1.5 text-[14px] font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-warm)]"
            >
              Reintentar
            </button>
          )}
          {error.suggestReRecord && onStartRecording && (
            <button
              type="button"
              onClick={() => {
                onDismiss();
                onStartRecording();
              }}
              className="btn-press inline-flex items-center gap-1.5 rounded-control border border-[var(--accent-warm-border)] bg-[var(--surface-chrome)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
            >
              <Mic className="size-4" strokeWidth={1.75} aria-hidden="true" />
              Grabar de nuevo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
