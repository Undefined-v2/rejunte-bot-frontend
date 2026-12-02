"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CameraCaptureModal } from "@/features/media";
import { IPhoneFrame } from "@/shared";
import { useChat } from "../hooks/useChat";
import { optimizeImageFile, validateFiles } from "../lib/validateFiles";
import { ChatHeader } from "./ChatHeader";
import { KitchenTableSketch } from "./ChatIllustrations";
import { ChatListView } from "./ChatListView";
import type { StagedAttachment } from "./composer/AttachmentList";
import { Composer } from "./composer/Composer";
import { MessageList } from "./MessageList";

const MODALITIES = ["Foto", "Video", "Audio", "Texto"];

export function ChatPage() {
  const [view, setView] = useState<"chat" | "list">("chat");
  const [draftText, setDraftText] = useState("");
  const [stagedAttachments, setStagedAttachments] = useState<
    StagedAttachment[]
  >([]);
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const galleryFallbackRef = useRef<HTMLInputElement>(null);
  const stagedRef = useRef<StagedAttachment[]>([]);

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
    sessions,
    activeSessionId,
    activeSession,
    messages,
    status,
    progress,
    error,
    runtimeBySession,
    sendMessage,
    cancelRequest,
    dismissError,
    createSession,
    selectSession,
    deleteSession,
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

  const handleCreateSession = useCallback(() => {
    clearStagedAttachments();
    setDraftText("");
    createSession();
    setView("chat");
  }, [clearStagedAttachments, createSession]);

  const handleSelectSession = useCallback(
    (sessionId: string) => {
      clearStagedAttachments();
      setDraftText("");
      selectSession(sessionId);
      setView("chat");
    },
    [clearStagedAttachments, selectSession]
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

      <div className="flex w-full max-w-[1120px] flex-col items-center justify-center md:flex-row md:items-center md:gap-10 lg:gap-12">
        {/* Desktop quiet editorial side panel */}
        <aside className="hidden lg:flex max-w-[290px] flex-col items-start text-left">
          <p className="font-serif text-[40px] font-medium leading-[1.06] tracking-[-0.02em] text-[var(--ink-primary)]">
            Rejunte
          </p>

          <p className="mt-3 text-[15px] leading-[1.55] text-[var(--ink-secondary)]">
            Mostrá lo que tenés en la heladera o la alacena y recibí recetas
            posibles con esos ingredientes.
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {MODALITIES.map((mode) => (
              <span
                key={mode}
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-2.5 py-0.5 text-[12.5px] font-semibold text-[var(--ink-primary)]"
              >
                {mode}
              </span>
            ))}
          </div>

          <p className="mt-5 text-[13px] leading-relaxed text-[var(--ink-muted)]">
            Podés crear múltiples chats y guardar tus recetas favoritas en el
            dispositivo. Tocá la flecha arriba a la izquierda del teléfono para
            ver todos tus chats.
          </p>

          <KitchenTableSketch className="mt-7 w-[220px]" />
        </aside>

        {/* Centerpiece iPhone frame (desktop) / full-bleed (mobile) */}
        <IPhoneFrame>
          {view === "list" ? (
            <ChatListView
              sessions={sessions}
              activeSessionId={activeSessionId}
              runtimeBySession={runtimeBySession}
              onSelectSession={handleSelectSession}
              onCreateSession={handleCreateSession}
              onDeleteSession={(id) => void deleteSession(id)}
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
                  <div className="rounded-2xl border-2 border-dashed border-[var(--accent-bot)] bg-[var(--surface-chrome)] px-5 py-4 text-center shadow-lg">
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
                title={activeSession.title}
                sessionsCount={sessions.length}
                hasMessages={messages.length > 0}
                isSending={status === "sending"}
                progressMessage={progress?.message}
                onOpenChatList={() => setView("list")}
                onCreateSession={handleCreateSession}
                onDeleteCurrentSession={() => {
                  clearStagedAttachments();
                  setDraftText("");
                  void deleteSession(activeSessionId);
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
                onOpenCamera={() => setIsCameraOpen(true)}
              />

              <Composer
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
