"use client";

import React, { useState } from "react";
import { RejunteAvatar } from "./ChatIllustrations";
import { ConfirmDialog } from "./ConfirmDialog";

interface ChatHeaderProps {
  isSending: boolean;
  hasMessages: boolean;
  onNewConversation: () => void;
}

export function ChatHeader({
  isSending,
  hasMessages,
  onNewConversation,
}: ChatHeaderProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleResetClick = () => {
    if (hasMessages) {
      setConfirmOpen(true);
      return;
    }
    onNewConversation();
  };

  return (
    <>
      <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-3.5 py-2.5 shadow-[0_1px_3px_rgba(20,25,22,0.06)]">
        <div className="flex min-w-0 items-center gap-2.5">
          <RejunteAvatar className="size-10" />
          <div className="min-w-0">
            <h1 className="truncate text-[16px] font-bold leading-tight text-[var(--ink-primary)]">
              Rejunte
            </h1>
            <p className="truncate text-[12px] font-medium leading-tight text-[var(--ink-muted)]">
              {isSending ? (
                <span className="font-semibold text-[var(--accent-bot)]">
                  pensando recetas…
                </span>
              ) : (
                "en línea · recetas con lo que tenés"
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetClick}
          aria-label="Nueva conversación"
          className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-bot)] hover:bg-[var(--surface-chrome)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          Nueva conversación
        </button>
      </header>

      <ConfirmDialog
        open={confirmOpen}
        title="¿Empezar una nueva conversación?"
        description="Se va a borrar el historial actual del chat para arrancar de cero."
        cancelLabel="Cancelar"
        confirmLabel="Empezar nueva"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onNewConversation();
        }}
      />
    </>
  );
}
