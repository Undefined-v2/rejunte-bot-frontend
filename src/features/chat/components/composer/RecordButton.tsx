"use client";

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
          className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-[var(--accent-warm)] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-warm)]"
        >
          Cancelar
        </button>

        <div className="flex items-center gap-2 text-[14px] font-semibold tabular-nums text-[var(--ink-primary)]">
          <span className="animate-record-blink size-2.5 rounded-full bg-[#C93B2B]" />
          <span>Grabando {formatSeconds(elapsedSeconds)}</span>
        </div>

        <button
          type="button"
          onClick={onStop}
          aria-label="Terminar grabación de audio"
          className="flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent-bot)] px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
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
      className="mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-bot)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="size-[18px]"
        aria-hidden="true"
      >
        <rect
          x="7"
          y="2.5"
          width="6"
          height="9.5"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <path
          d="M4.5 9.8C4.5 12.8 7 15 10 15C13 15 15.5 12.8 15.5 9.8M10 15V17.8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
