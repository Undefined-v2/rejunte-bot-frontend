"use client";

import React, { useState } from "react";
import { ConfirmDialog } from "@/shared";
import type { ConversationRuntime } from "../hooks/useChat";
import type { Conversation } from "../types";
import { RejunteAvatar } from "./ChatIllustrations";

interface ChatListViewProps {
  conversations: Conversation[];
  activeConversationId: string;
  runtimeByConversation: Record<string, ConversationRuntime>;
  favoritesCount: number;
  onSelectConversation: (id: string) => void;
  onCreateConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onOpenFavorites: () => void;
}

function countRecipes(conversation: Conversation): number {
  return conversation.messages.reduce((total, msg) => {
    if (msg.role === "assistant") {
      return total + msg.response.recipes.length;
    }
    return total;
  }, 0);
}

function getLastPreview(conversation: Conversation): string {
  const last = conversation.messages[conversation.messages.length - 1];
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

function formatConversationTime(timestamp: number): string {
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
  conversations,
  activeConversationId,
  runtimeByConversation,
  favoritesCount,
  onSelectConversation,
  onCreateConversation,
  onDeleteConversation,
  onOpenFavorites,
}: ChatListViewProps) {
  const [conversationToDelete, setConversationToDelete] =
    useState<Conversation | null>(null);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--surface-chrome)]">
      {/* Chats Header */}
      <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-4 py-3">
        <div>
          <h1 className="font-serif text-[24px] font-medium leading-tight text-[var(--ink-primary)]">
            Chats
          </h1>
          <p className="text-[12px] font-medium text-[var(--ink-muted)]">
            Tus conversaciones
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenFavorites}
            aria-label="Ver recetas favoritas"
            className="flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-[12.5px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-warm)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            <svg
              viewBox="0 0 20 20"
              fill={favoritesCount > 0 ? "currentColor" : "none"}
              className={`size-3.5 ${
                favoritesCount > 0 ? "text-[var(--accent-warm)]" : ""
              }`}
              aria-hidden="true"
            >
              <path
                d="M10 16.5C10 16.5 3.5 12.4 3.5 7.6C3.5 5.3 5.2 3.5 7.3 3.5C8.6 3.5 9.5 4.2 10 5.1C10.5 4.2 11.4 3.5 12.7 3.5C14.8 3.5 16.5 5.3 16.5 7.6C16.5 12.4 10 16.5 10 16.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            Favoritas
            {favoritesCount > 0 && (
              <span className="tabular-nums text-[11.5px]">
                ({favoritesCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onCreateConversation}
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
        </div>
      </header>

      {/* Conversation List */}
      <div className="chat-scroller flex-1 overflow-y-auto bg-[var(--surface-chrome)]">
        <ul className="divide-y divide-[var(--border-hairline)]">
          {conversations.map((conversation) => {
            const isActive = conversation.id === activeConversationId;
            const recipesCount = countRecipes(conversation);
            const runtime = runtimeByConversation[conversation.id];
            const isSending = runtime?.status === "sending";

            return (
              <li
                key={conversation.id}
                className={`group flex items-center gap-2 transition-colors ${
                  isActive
                    ? "bg-[var(--surface-subtle)]"
                    : "hover:bg-[var(--surface-subtle)]/70"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conversation.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent-bot)]"
                >
                  <RejunteAvatar className="size-11" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[15px] font-bold text-[var(--ink-primary)]">
                        {conversation.title}
                      </span>
                      <span className="shrink-0 text-[11.5px] font-medium tabular-nums text-[var(--ink-muted)]">
                        {formatConversationTime(conversation.updatedAt)}
                      </span>
                    </div>

                    {isSending ? (
                      <p className="mt-0.5 truncate text-[13px] font-semibold text-[var(--accent-bot)]">
                        {runtime?.progress?.message ?? "Enviando…"}
                      </p>
                    ) : (
                      <p className="mt-0.5 truncate text-[13px] text-[var(--ink-secondary)]">
                        {getLastPreview(conversation)}
                      </p>
                    )}

                    {recipesCount > 0 && (
                      <div className="mt-1.5">
                        <span className="inline-block rounded-full bg-[var(--bubble-out)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                          {recipesCount === 1
                            ? "1 receta"
                            : `${recipesCount} recetas`}
                        </span>
                      </div>
                    )}
                  </div>
                </button>

                {(conversation.messages.length > 0 ||
                  conversation.conversationId !== null) && (
                  <button
                    type="button"
                    onClick={() => setConversationToDelete(conversation)}
                    aria-label={`Eliminar chat ${conversation.title}`}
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
        open={conversationToDelete !== null}
        title="¿Eliminar este chat?"
        description={
          conversationToDelete
            ? `Se va a borrar "${conversationToDelete.title}" de este dispositivo.`
            : ""
        }
        cancelLabel="Cancelar"
        confirmLabel="Eliminar"
        onCancel={() => setConversationToDelete(null)}
        onConfirm={() => {
          if (conversationToDelete) {
            onDeleteConversation(conversationToDelete.id);
          }
          setConversationToDelete(null);
        }}
      />
    </div>
  );
}
