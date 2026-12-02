"use client";

import { Mic } from "lucide-react";
import React from "react";

interface RecordButtonProps {
  isRecording: boolean;
  elapsedSeconds: number;
  disabled?: boolean;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
}

function formatSeconds(total: number): string {
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function RecordButton({
  isRecording,
  elapsedSeconds,
  disabled,
  onStart,
  onStop,
  onCancel,
}: RecordButtonProps) {
  if (isRecording) {
    return (
      <div className="flex flex-1 items-center justify-between gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-pill px-3 py-1.5 text-[13px] font-semibold text-[var(--accent-warm)] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-warm)]"
        >
          Cancelar
        </button>

        <div className="flex items-center gap-2 text-[14px] font-semibold tabular-nums text-[var(--ink-primary)]">
          <span className="animate-record-blink size-2.5 rounded-pill bg-[#C93B2B]" />
          <span>Grabando {formatSeconds(elapsedSeconds)}</span>
        </div>

        <button
          type="button"
          onClick={onStop}
          aria-label="Terminar grabación de audio"
          className="btn-press flex h-10 items-center gap-1.5 rounded-pill bg-[var(--accent-bot)] px-4 text-[13px] font-semibold text-white shadow-sm hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          Listo
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onStart}
      aria-label="Grabar audio"
      className="btn-press mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-bot)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
    >
      <Mic className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
