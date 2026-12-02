"use client";

import React from "react";
import { RejunteAvatar } from "./ChatIllustrations";

interface ChatHeaderProps {
  title: string;
  sessionsCount: number;
  isSending: boolean;
  progressMessage?: string | null;
  onOpenChatList: () => void;
  onCreateSession: () => void;
}

export function ChatHeader({
  title,
  sessionsCount,
  isSending,
  progressMessage,
  onOpenChatList,
  onCreateSession,
}: ChatHeaderProps) {
  return (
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
          {sessionsCount > 1 && (
            <span className="text-[12.5px] font-bold tabular-nums">
              {sessionsCount}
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
              "Rejunte · recetas guardadas"
            )}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={isSending}
        onClick={onCreateSession}
        aria-label="Nuevo chat"
        className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-bot)] hover:bg-[var(--surface-chrome)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
      >
        + Nuevo
      </button>
    </header>
  );
}
