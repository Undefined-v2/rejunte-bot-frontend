"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useChat } from "@/hooks/useChat";
import {
  optimizeImageFile,
  validateFiles,
} from "@/lib/validateFiles";
import { CameraCaptureModal } from "./CameraCaptureModal";
import { ChatHeader } from "./ChatHeader";
import { KitchenTableSketch } from "./ChatIllustrations";
import { Composer } from "./composer/Composer";
import type { StagedAttachment } from "./composer/AttachmentList";
import { IPhoneFrame } from "./IPhoneFrame";
import { MessageList } from "./MessageList";

const MODALITIES = ["Foto", "Video", "Audio", "Texto"];

export function ChatPage() {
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
    messages,
    status,
    error,
    sendMessage,
    cancelRequest,
    dismissError,
    resetConversation,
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

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(event.dataTransfer.files);
    if (dropped.length > 0) {
      void addFiles(dropped);
    }
  };

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center bg-[var(--surface-desk)] md:px-8 md:py-4">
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

      <div className="flex w-full max-w-[1080px] flex-col items-center justify-center md:flex-row md:items-center md:gap-12 lg:gap-16">
        {/* Desktop quiet editorial side panel */}
        <aside className="hidden lg:flex max-w-[350px] flex-col items-start text-left">
          <p className="font-serif text-[46px] font-medium leading-[1.06] tracking-[-0.02em] text-[var(--ink-primary)]">
            Rejunte
          </p>

          <p className="mt-3.5 text-[16px] leading-[1.58] text-[var(--ink-secondary)]">
            Mostrá lo que tenés en la heladera o la alacena y recibí recetas
            posibles con esos ingredientes.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {MODALITIES.map((mode) => (
              <span
                key={mode}
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-3 py-1 text-[13px] font-semibold text-[var(--ink-primary)]"
              >
                {mode}
              </span>
            ))}
          </div>

          <p className="mt-6 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
            Podés arrastrar archivos sobre el chat, pegar imágenes con Ctrl+V,
            sacar una foto con tu cámara o grabar un audio.
          </p>

          <KitchenTableSketch className="mt-8 w-[250px]" />
        </aside>

        {/* Centerpiece iPhone frame (desktop) / full-bleed (mobile) */}
        <IPhoneFrame>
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
              isSending={status === "sending"}
              hasMessages={messages.length > 0}
              onNewConversation={() => {
                clearStagedAttachments();
                setDraftText("");
                void resetConversation();
              }}
            />

            <MessageList
              messages={messages}
              status={status}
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
        </IPhoneFrame>
      </div>
    </main>
  );
}
