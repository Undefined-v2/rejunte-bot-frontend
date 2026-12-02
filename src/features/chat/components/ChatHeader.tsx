"use client";

import { ChevronLeft, Plus, Trash2 } from "lucide-react";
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
            className="flex h-9 shrink-0 items-center gap-0.5 rounded-pill px-1.5 text-[var(--accent-bot)] transition-colors hover:bg-black/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            <ChevronLeft className="size-5" strokeWidth={2} aria-hidden="true" />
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
              className="btn-press flex size-9 items-center justify-center rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:border-[var(--accent-warm)] hover:bg-[var(--accent-warm-bg)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-warm)]"
            >
              <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onCreateConversation}
            aria-label="Nuevo chat"
            className="btn-press flex h-9 items-center gap-1 rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-[12px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-bot)] hover:bg-[var(--surface-chrome)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
            Nuevo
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
