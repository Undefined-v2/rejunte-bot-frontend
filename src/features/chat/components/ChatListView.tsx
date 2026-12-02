"use client";

import React, { useState } from "react";
import { ConfirmDialog } from "@/shared";
import type { SessionRuntime } from "../hooks/useChat";
import type { ChatSession } from "../types";
import { RejunteAvatar } from "./ChatIllustrations";

interface ChatListViewProps {
  sessions: ChatSession[];
  activeSessionId: string;
  runtimeBySession: Record<string, SessionRuntime>;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (sessionId: string) => void;
}

function countSavedRecipes(session: ChatSession): number {
  return session.messages.reduce((total, msg) => {
    if (msg.role === "assistant") {
      return total + msg.response.recipes.length;
    }
    return total;
  }, 0);
}

function getLastPreview(session: ChatSession): string {
  const last = session.messages[session.messages.length - 1];
  if (!last) return "Tocá para escribir o mandar una foto…";
  if (last.role === "user") {
    if (last.text.trim()) return `Vos: ${last.text.trim()}`;
    const att = last.attachments[0];
    if (att?.kind === "image") return "Vos: Foto de ingredientes";
    if (att?.kind === "video") return "Vos: Video de cocina";
    if (att?.kind === "audio") return "Vos: Nota de voz";
    return "Vos: Archivo adjunto";
  }
  return last.response.message || "Recetas sugeridas";
}

function formatSessionTime(timestamp: number): string {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return date.toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  return date.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
  });
}

export function ChatListView({
  sessions,
  activeSessionId,
  runtimeBySession,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
}: ChatListViewProps) {
  const [sessionToDelete, setSessionToDelete] = useState<ChatSession | null>(
    null
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--surface-chrome)]">
      {/* Chats Header */}
      <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-4 py-3">
        <div>
          <h1 className="font-serif text-[24px] font-medium leading-tight text-[var(--ink-primary)]">
            Chats
          </h1>
          <p className="text-[12px] font-medium text-[var(--ink-muted)]">
            Tus sesiones y recetas guardadas
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateSession}
          aria-label="Crear nuevo chat"
          className="flex items-center gap-1.5 rounded-full bg-[var(--accent-bot)] px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            className="size-3.5"
            aria-hidden="true"
          >
            <path
              d="M8 3V13M3 8H13"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          Nuevo chat
        </button>
      </header>

      {/* Session List */}
      <div className="chat-scroller flex-1 overflow-y-auto bg-[var(--surface-chrome)]">
        <ul className="divide-y divide-[var(--border-hairline)]">
          {sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const recipesCount = countSavedRecipes(session);
            const runtime = runtimeBySession[session.id];
            const isSessionSending = runtime?.status === "sending";

            return (
              <li
                key={session.id}
                className={`group flex items-center gap-2 transition-colors ${
                  isActive
                    ? "bg-[var(--surface-subtle)]"
                    : "hover:bg-[var(--surface-subtle)]/70"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSession(session.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent-bot)]"
                >
                  <RejunteAvatar className="size-11" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[15px] font-bold text-[var(--ink-primary)]">
                        {session.title}
                      </span>
                      <span className="shrink-0 text-[11.5px] font-medium tabular-nums text-[var(--ink-muted)]">
                        {formatSessionTime(session.updatedAt)}
                      </span>
                    </div>

                    {isSessionSending ? (
                      <p className="mt-0.5 truncate text-[13px] font-semibold text-[var(--accent-bot)]">
                        {runtime?.progress?.message ?? "Enviando…"}
                      </p>
                    ) : (
                      <p className="mt-0.5 truncate text-[13px] text-[var(--ink-secondary)]">
                        {getLastPreview(session)}
                      </p>
                    )}

                    {recipesCount > 0 && (
                      <div className="mt-1.5">
                        <span className="inline-block rounded-full bg-[var(--bubble-out)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                          {recipesCount === 1
                            ? "1 receta guardada"
                            : `${recipesCount} recetas guardadas`}
                        </span>
                      </div>
                    )}
                  </div>
                </button>

                {(session.messages.length > 0 ||
                  session.conversationId !== null) && (
                  <button
                    type="button"
                    onClick={() => setSessionToDelete(session)}
                    aria-label={`Eliminar chat ${session.title}`}
                    className="mr-2.5 flex size-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--accent-warm-bg)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-warm)]"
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
              </li>
            );
          })}
        </ul>
      </div>

      <ConfirmDialog
        open={sessionToDelete !== null}
        title="¿Eliminar este chat?"
        description={
          sessionToDelete
            ? `Se va a borrar "${sessionToDelete.title}" y sus recetas guardadas de este dispositivo.`
            : ""
        }
        cancelLabel="Cancelar"
        confirmLabel="Eliminar"
        onCancel={() => setSessionToDelete(null)}
        onConfirm={() => {
          if (sessionToDelete) {
            onDeleteSession(sessionToDelete.id);
          }
          setSessionToDelete(null);
        }}
      />
    </div>
  );
}
