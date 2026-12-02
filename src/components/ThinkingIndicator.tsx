"use client";

import React from "react";

interface ThinkingIndicatorProps {
  onCancel: () => void;
}

export function ThinkingIndicator({ onCancel }: ThinkingIndicatorProps) {
  return (
    <div className="animate-bubble-in mt-3 flex justify-start">
      <div className="flex items-center gap-3 rounded-2xl rounded-tl-[5px] border border-[var(--bubble-in-border)] bg-[var(--bubble-in)] px-3.5 py-2.5 shadow-[0_1px_2.5px_rgba(20,25,22,0.1)]">
        <div className="flex items-center gap-1" aria-hidden="true">
          <span className="typing-dot size-2 rounded-full bg-[var(--accent-bot)]" />
          <span className="typing-dot size-2 rounded-full bg-[var(--accent-bot)]" />
          <span className="typing-dot size-2 rounded-full bg-[var(--accent-bot)]" />
        </div>

        <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
          Pensando recetas…
        </span>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-warm)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
