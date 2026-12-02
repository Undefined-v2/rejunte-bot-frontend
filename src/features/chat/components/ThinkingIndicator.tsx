"use client";

import React from "react";
import type { ChatProgress } from "../types";

interface ThinkingIndicatorProps {
  progress: ChatProgress | null;
  onCancel: () => void;
}

function StageIcon({ stage }: { stage?: string }) {
  if (stage === "ingredients") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="size-4 shrink-0 text-[var(--accent-bot)]"
        aria-hidden="true"
      >
        <path
          d="M4 10.5L8 14.5L16 5.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (stage === "recipe") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="size-4 shrink-0 text-[var(--accent-bot)]"
        aria-hidden="true"
      >
        <path
          d="M4 15.5H16M5.5 11.8L12.6 4.7L15.3 7.4L8.2 14.5H5.5V11.8Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      <span className="typing-dot size-1.5 rounded-full bg-[var(--accent-bot)]" />
      <span className="typing-dot size-1.5 rounded-full bg-[var(--accent-bot)]" />
      <span className="typing-dot size-1.5 rounded-full bg-[var(--accent-bot)]" />
    </div>
  );
}

export function ThinkingIndicator({
  progress,
  onCancel,
}: ThinkingIndicatorProps) {
  const displayText = progress?.message || "Enviando…";

  return (
    <div className="animate-bubble-in mt-3 flex justify-start">
      <div className="flex max-w-[92%] items-center gap-2.5 rounded-2xl rounded-tl-[5px] border border-[var(--bubble-in-border)] bg-[var(--bubble-in)] px-3.5 py-2.5 shadow-[0_1px_2.5px_rgba(20,25,22,0.1)]">
        <StageIcon stage={progress?.stage} />

        <span
          key={displayText}
          className="animate-bubble-in text-[13.5px] font-medium leading-snug text-[var(--ink-primary)]"
        >
          {displayText}
        </span>

        <button
          type="button"
          onClick={onCancel}
          className="ml-1 shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-warm)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
