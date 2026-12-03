"use client";

import React, { useEffect, useRef } from "react";
import type { ChatError, ChatMessage, ChatProgress, Recipe } from "../types";
import { AssistantMessage } from "./AssistantMessage";
import { KitchenWallpaperPattern } from "./ChatIllustrations";
import { EmptyState } from "./EmptyState";
import { ErrorBanner } from "./ErrorBanner";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { UserMessage } from "./UserMessage";

interface MessageListProps {
  messages: ChatMessage[];
  status: "idle" | "sending" | "error";
  progress: ChatProgress | null;
  error: ChatError | null;
  onCancel: () => void;
  onDismissError: () => void;
  onSelectExample: (text: string) => void;
  onQuickReply: (text: string) => void;
  onConfirmTranscript: (correctedText?: string) => void;
  onOpenCamera: () => void;
  onStartRecording: () => void;
  onFocusInput: () => void;
  isRecipeFavorite: (recipe: Recipe) => boolean;
  onToggleFavorite: (recipe: Recipe, withoutUserIngredients?: boolean) => void;
}

export function MessageList({
  messages,
  status,
  progress,
  error,
  onCancel,
  onDismissError,
  onSelectExample,
  onQuickReply,
  onConfirmTranscript,
  onOpenCamera,
  onStartRecording,
  onFocusInput,
  isRecipeFavorite,
  onToggleFavorite,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status, progress, error]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-chat)]">
      <KitchenWallpaperPattern />

      <div
        role="log"
        aria-live="polite"
        aria-label="Mensajes del chat"
        className="chat-scroller relative z-10 flex-1 overflow-y-auto px-3.5 py-4"
      >
        {messages.length === 0 && status !== "sending" ? (
          <>
            <EmptyState
              onSelectExample={onSelectExample}
              onOpenCamera={onOpenCamera}
            />
            {error && (
              <ErrorBanner
                error={error}
                onDismiss={onDismissError}
                onStartRecording={onStartRecording}
              />
            )}
          </>
        ) : (
          <div className="flex flex-col">
            <div className="mb-3 flex justify-center">
              <span className="rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-3.5 py-0.5 text-[12px] font-semibold text-[var(--ink-secondary)] shadow-[0_1px_2px_rgba(20,25,22,0.08)]">
                Hoy
              </span>
            </div>

            {messages.map((message, index) => {
              const prev = messages[index - 1];
              const isFirstInGroup = !prev || prev.role !== message.role;
              const isLastMessage = index === messages.length - 1;

              if (message.role === "user") {
                return (
                  <UserMessage
                    key={message.id}
                    text={message.text}
                    attachments={message.attachments}
                    time={message.time}
                    isFirstInGroup={isFirstInGroup}
                  />
                );
              }

              return (
                <AssistantMessage
                  key={message.id}
                  response={message.response}
                  time={message.time}
                  isFirstInGroup={isFirstInGroup}
                  isLastMessage={isLastMessage}
                  isSending={status === "sending"}
                  onQuickReply={onQuickReply}
                  onConfirmTranscript={onConfirmTranscript}
                  onOpenCamera={onOpenCamera}
                  onStartRecording={onStartRecording}
                  onFocusInput={onFocusInput}
                  isRecipeFavorite={isRecipeFavorite}
                  onToggleFavorite={onToggleFavorite}
                />
              );
            })}

            {status === "sending" && (
              <ThinkingIndicator progress={progress} onCancel={onCancel} />
            )}

            {error && (
              <ErrorBanner
                error={error}
                onDismiss={onDismissError}
                onStartRecording={onStartRecording}
              />
            )}
          </div>
        )}

        <div ref={bottomRef} className="h-1" />
      </div>
    </div>
  );
}
