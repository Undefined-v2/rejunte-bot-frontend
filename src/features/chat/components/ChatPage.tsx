"use client";

import { ArrowUpRight, Camera, Mic, Type, Video } from "lucide-react";
import Image from "next/image";
import React, { useCallback, useEffect, useRef, useState } from "react";
import rejunteLogo from "@/assets/img/rejunte-logo.webp";
import { CameraCaptureModal } from "@/features/media";
import { FavoritesView, useFavoriteRecipes } from "@/features/recipes";
import { IPhoneFrame } from "@/shared";
import { useChat } from "../hooks/useChat";
import { optimizeImageFile, validateFiles } from "../lib/validateFiles";
import { ChatHeader } from "./ChatHeader";
import { KitchenTableSketch } from "./ChatIllustrations";
import { ChatListView } from "./ChatListView";
import type { StagedAttachment } from "./composer/AttachmentList";
import { Composer, type ComposerHandle } from "./composer/Composer";
import { MessageList } from "./MessageList";

const MODALITIES = [
  { label: "Foto", Icon: Camera },
  { label: "Video", Icon: Video },
  { label: "Audio", Icon: Mic },
  { label: "Texto", Icon: Type },
] as const;

export function ChatPage() {
  const [view, setView] = useState<"chat" | "list" | "favorites">("list");
  const [draftText, setDraftText] = useState("");
  const [stagedAttachments, setStagedAttachments] = useState<
    StagedAttachment[]
  >([]);
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<ComposerHandle>(null);
  const galleryFallbackRef = useRef<HTMLInputElement>(null);
  const stagedRef = useRef<StagedAttachment[]>([]);

  const { favorites, isFavorite, toggleFavorite } = useFavoriteRecipes();

  useEffect(() => {
    stagedRef.current = stagedAttachments;
  }, [stagedAttachments]);

  // Revoke any remaining staged preview URLs on unmount
  useEffect(() => {
    return () => {
      for (const item of stagedRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const addFiles = useCallback(async (incomingRaw: File[]) => {
    if (incomingRaw.length === 0) return;

    const prepared = await Promise.all(
      incomingRaw.map((file) => optimizeImageFile(file))
    );

    const existingValid = stagedRef.current
      .filter((item) => !item.error)
      .map((item) => item.file);

    const validation = validateFiles(prepared, existingValid);
    setBatchErrors(validation.batchErrors);

    const newEntries: StagedAttachment[] = validation.entries.map((entry) => ({
      id: `att-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      file: entry.file,
      kind: entry.kind,
      previewUrl:
        !entry.error &&
        entry.kind &&
        typeof URL !== "undefined" &&
        typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(entry.file)
          : null,
      error: entry.error,
    }));

    setStagedAttachments((prev) => [...prev, ...newEntries]);
  }, []);

  const restoreDraft = useCallback(
    ({ text, files }: { text: string; files: File[] }) => {
      setDraftText(text);
      if (files.length > 0) {
        void addFiles(files);
      }
    },
    [addFiles]
  );

  const {
    conversations,
    activeConversationId,
    activeConversation,
    messages,
    status,
    progress,
    error,
    runtimeByConversation,
    sendMessage,
    cancelRequest,
    dismissError,
    createConversation,
    selectConversation,
    deleteConversation,
  } = useChat({ onRestoreDraft: restoreDraft });

  const clearStagedAttachments = useCallback(() => {
    for (const item of stagedRef.current) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
    setStagedAttachments([]);
    setBatchErrors([]);
  }, []);

  const handleRemoveAttachment = useCallback((id: string) => {
    setStagedAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) {
        setBatchErrors([]);
      }
      return next;
    });
  }, []);

  const handleSubmit = useCallback(() => {
    const validFiles = stagedAttachments
      .filter((item) => !item.error)
      .map((item) => item.file);
    const currentText = draftText;

    setDraftText("");
    clearStagedAttachments();

    void sendMessage({ text: currentText, files: validFiles });
  }, [clearStagedAttachments, draftText, sendMessage, stagedAttachments]);

  const handleSelectExample = useCallback((exampleText: string) => {
    setDraftText(exampleText);
    textareaRef.current?.focus();
  }, []);

  const handleQuickReply = useCallback(
    (replyText: string) => {
      void sendMessage({ text: replyText, files: [] });
    },
    [sendMessage]
  );

  const handleConfirmTranscript = useCallback(
    (correctedText?: string) => {
      void sendMessage({
        text: correctedText ?? "",
        files: [],
        confirmTranscript: true,
      });
    },
    [sendMessage]
  );

  const handleCameraCapture = useCallback(
    async ({
      url,
      name,
      caption,
    }: {
      url: string;
      name: string;
      caption?: string;
    }) => {
      setIsCameraOpen(false);
      try {
        const res = await fetch(url);
        const blob = await res.blob();
        const file = new File([blob], name, {
          type: blob.type || "image/jpeg",
          lastModified: Date.now(),
        });
        URL.revokeObjectURL(url);
        await sendMessage({ text: caption ?? "", files: [file] });
      } catch {
        URL.revokeObjectURL(url);
      }
    },
    [sendMessage]
  );

  const handleCreateConversation = useCallback(() => {
    clearStagedAttachments();
    setDraftText("");
    createConversation();
    setView("chat");
  }, [clearStagedAttachments, createConversation]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      clearStagedAttachments();
      setDraftText("");
      selectConversation(id);
      setView("chat");
    },
    [clearStagedAttachments, selectConversation]
  );

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (view !== "chat") return;
    const dropped = Array.from(event.dataTransfer.files);
    if (dropped.length > 0) {
      void addFiles(dropped);
    }
  };

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center bg-[var(--surface-desk)] md:px-6 md:py-3">
      {/* Hidden mobile camera capture fallback for gallery/error */}
      <input
        ref={galleryFallbackRef}
        type="file"
        accept="image/jpeg,image/png,image/gif"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length > 0) {
            void addFiles(picked);
          }
          e.target.value = "";
        }}
      />

      <div className="flex w-full max-w-[1160px] flex-col items-center justify-center md:flex-row md:items-center md:gap-10 lg:gap-14">
        {/* Desktop quiet editorial side panel */}
        <aside className="hidden lg:flex max-w-[330px] flex-col items-start text-left">
          <Image
            src={rejunteLogo}
            alt="Rejunte"
            priority
            className="h-12 w-auto dark:brightness-0 dark:invert"
          />

          <p className="mt-4 text-[18px] font-medium leading-[1.5] text-[var(--ink-primary)]">
            Mostrá lo que tenés en la heladera o la alacena y recibí recetas
            posibles con esos ingredientes.
          </p>

          <ul className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14.5px] font-semibold text-[var(--ink-primary)]">
            {MODALITIES.map(({ label, Icon }) => (
              <li key={label} className="inline-flex items-center gap-1.5">
                <Icon
                  className="size-4 text-[var(--accent-bot)]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </li>
            ))}
          </ul>

          <p className="mt-5 text-[14.5px] leading-[1.6] text-[var(--ink-secondary)]">
            Podés crear múltiples chats y guardar tus recetas favoritas en el
            dispositivo. Tocá la flecha arriba a la izquierda del teléfono para
            ver tus chats o tus favoritas.
          </p>

          <KitchenTableSketch className="mt-8 w-[230px]" />

          <footer className="mt-7 w-full border-t border-[var(--border-hairline)] pt-4 text-[13px] leading-[1.55] text-[var(--ink-muted)]">
            Proyecto desarrollado para la{" "}
            <a
              href="https://hackathon-tup-2026.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--ink-secondary)] underline decoration-[var(--border-hairline)] underline-offset-2 transition-colors hover:text-[var(--accent-bot)] hover:decoration-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
            >
              Hackatón organizada por la UTN Pacheco
              <ArrowUpRight
                className="ml-0.5 inline size-3.5 align-text-bottom"
                strokeWidth={2}
                aria-hidden="true"
              />
            </a>
            .
          </footer>
        </aside>

        {/* Centerpiece iPhone frame (desktop) / full-bleed (mobile) */}
        <IPhoneFrame>
          {view === "list" ? (
            <ChatListView
              conversations={conversations}
              activeConversationId={activeConversationId}
              runtimeByConversation={runtimeByConversation}
              favoritesCount={favorites.length}
              onSelectConversation={handleSelectConversation}
              onCreateConversation={handleCreateConversation}
              onDeleteConversation={(id) => void deleteConversation(id)}
              onOpenFavorites={() => setView("favorites")}
            />
          ) : view === "favorites" ? (
            <FavoritesView
              favorites={favorites}
              onBackToChats={() => setView("list")}
              onToggleFavorite={toggleFavorite}
            />
          ) : (
            <div
              className="relative flex min-h-0 flex-1 flex-col"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsDragging(false);
                }
              }}
              onDrop={handleDrop}
            >
              {isCameraOpen && (
                <CameraCaptureModal
                  onClose={() => setIsCameraOpen(false)}
                  onFallbackGallery={() => galleryFallbackRef.current?.click()}
                  onCapture={(payload) => void handleCameraCapture(payload)}
                />
              )}

              {isDragging && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[var(--accent-bot)]/15 backdrop-blur-[2px]">
                  <div className="rounded-bubble border-2 border-dashed border-[var(--accent-bot)] bg-[var(--surface-chrome)] px-5 py-4 text-center shadow-lg">
                    <p className="text-[15px] font-bold text-[var(--ink-primary)]">
                      Soltá tus archivos acá
                    </p>
                    <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
                      JPG, PNG, GIF, MP4, WAV, MP3 o FLAC
                    </p>
                  </div>
                </div>
              )}

              <ChatHeader
                title={activeConversation.title}
                conversationsCount={conversations.length}
                hasMessages={messages.length > 0}
                isSending={status === "sending"}
                progressMessage={progress?.message}
                onOpenChatList={() => setView("list")}
                onCreateConversation={handleCreateConversation}
                onDeleteCurrentConversation={() => {
                  clearStagedAttachments();
                  setDraftText("");
                  void deleteConversation(activeConversationId);
                }}
              />

              <MessageList
                messages={messages}
                status={status}
                progress={progress}
                error={error}
                onCancel={cancelRequest}
                onDismissError={dismissError}
                onSelectExample={handleSelectExample}
                onQuickReply={handleQuickReply}
                onConfirmTranscript={handleConfirmTranscript}
                onOpenCamera={() => setIsCameraOpen(true)}
                onStartRecording={() => composerRef.current?.startRecording()}
                onFocusInput={() => composerRef.current?.focusInput()}
                isRecipeFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
              />

              <Composer
                ref={composerRef}
                text={draftText}
                attachments={stagedAttachments}
                batchErrors={batchErrors}
                isSending={status === "sending"}
                onTextChange={setDraftText}
                onAddFiles={(files) => void addFiles(files)}
                onRemoveAttachment={handleRemoveAttachment}
                onOpenCamera={() => setIsCameraOpen(true)}
                onSubmit={handleSubmit}
                textareaRef={textareaRef}
              />
            </div>
          )}
        </IPhoneFrame>
      </div>
    </main>
  );
}
