"use client";

import { Check, Pencil } from "lucide-react";
import React from "react";
import type { ChatProgress } from "../types";

interface ThinkingIndicatorProps {
  progress: ChatProgress | null;
  onCancel: () => void;
}

function StageIcon({ stage }: { stage?: string }) {
  if (stage === "ingredients") {
    return (
      <Check
        className="size-4 text-[var(--accent-bot)]"
        strokeWidth={2}
        aria-hidden="true"
      />
    );
  }
  if (stage === "recipe") {
    return (
      <Pencil
        className="size-4 text-[var(--accent-bot)]"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  }
  return (
    <div className="flex items-center gap-[3px]" aria-hidden="true">
      <span className="typing-dot size-1.5 rounded-pill bg-[var(--accent-bot)]" />
      <span className="typing-dot size-1.5 rounded-pill bg-[var(--accent-bot)]" />
      <span className="typing-dot size-1.5 rounded-pill bg-[var(--accent-bot)]" />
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
      <div className="flex min-h-[48px] w-full max-w-[340px] items-center gap-2.5 rounded-bubble rounded-tl-bubble-tail border border-[var(--bubble-in-border)] bg-[var(--bubble-in)] px-3.5 py-2.5 shadow-[0_1px_2.5px_rgba(20,25,22,0.1)]">
        <div className="flex size-6 shrink-0 items-center justify-center">
          <StageIcon stage={progress?.stage} />
        </div>

        <span
          key={displayText}
          className="animate-text-fade min-w-0 flex-1 text-[13.5px] font-medium leading-snug text-[var(--ink-primary)]"
        >
          {displayText}
        </span>

        <button
          type="button"
          onClick={onCancel}
          className="btn-press shrink-0 rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[12px] font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent-warm)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
