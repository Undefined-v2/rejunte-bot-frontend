"use client";

import React, { useState } from "react";
import { ConfirmDialog } from "@/shared";
import { RejunteAvatar } from "./ChatIllustrations";

interface ChatHeaderProps {
  title: string;
  conversationsCount: number;
  hasMessages: boolean;
  isSending: boolean;
  progressMessage?: string | null;
  onOpenChatList: () => void;
  onCreateConversation: () => void;
  onDeleteCurrentConversation: () => void;
}

export function ChatHeader({
  title,
  conversationsCount,
  hasMessages,
  isSending,
  progressMessage,
  onOpenChatList,
  onCreateConversation,
  onDeleteCurrentConversation,
}: ChatHeaderProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  return (
    <>
      <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-2.5 py-2.5 shadow-[0_1px_3px_rgba(20,25,22,0.06)]">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenChatList}
            aria-label="Ver lista de chats"
            className="flex h-9 shrink-0 items-center gap-0.5 rounded-full px-1.5 text-[var(--accent-bot)] transition-colors hover:bg-black/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="size-5"
              aria-hidden="true"
            >
              <path
                d="M12.5 4.5L7 10L12.5 15.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {conversationsCount > 1 && (
              <span className="text-[12.5px] font-bold tabular-nums">
                {conversationsCount}
              </span>
            )}
          </button>

          <RejunteAvatar className="size-9" />

          <div className="min-w-0">
            <h1 className="truncate text-[15.5px] font-bold leading-tight text-[var(--ink-primary)]">
              {title === "Nuevo chat" ? "Rejunte" : title}
            </h1>
            <p className="truncate text-[12px] font-medium leading-tight text-[var(--ink-muted)]">
              {isSending ? (
                <span className="font-semibold text-[var(--accent-bot)]">
                  {progressMessage ?? "Enviando…"}
                </span>
              ) : (
                "Rejunte · en línea"
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {hasMessages && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              aria-label="Eliminar este chat"
              title="Eliminar este chat"
              className="flex size-8 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-warm)] hover:bg-[var(--accent-warm-bg)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-warm)]"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="size-4"
                aria-hidden="true"
              >
                <path
                  d="M4.5 6H15.5M8 6V4.5C8 3.9 8.4 3.5 9 3.5H11C11.6 3.5 12 3.9 12 4.5V6M6 6L6.7 15.6C6.8 16.4 7.4 17 8.2 17H11.8C12.6 17 13.2 16.4 13.3 15.6L14 6"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={onCreateConversation}
            aria-label="Nuevo chat"
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-bot)] hover:bg-[var(--surface-chrome)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            + Nuevo
          </button>
        </div>
      </header>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="¿Eliminar este chat?"
        description="Se va a borrar este chat de este dispositivo."
        cancelLabel="Cancelar"
        confirmLabel="Eliminar"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          onDeleteCurrentConversation();
        }}
      />
    </>
  );
}
