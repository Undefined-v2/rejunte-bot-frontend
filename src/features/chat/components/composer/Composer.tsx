"use client";

import { Camera, Plus, Send, X } from "lucide-react";
import React, { useEffect, useId, useImperativeHandle, useRef } from "react";
import { useAudioRecorder } from "@/features/media";
import { FILE_INPUT_ACCEPT, MAX_TEXT_LENGTH } from "../../lib/validateFiles";
import { AttachmentList, type StagedAttachment } from "./AttachmentList";
import { RecordButton } from "./RecordButton";

export interface ComposerHandle {
  startRecording: () => void;
  focusInput: () => void;
}

interface ComposerProps {
  ref?: React.Ref<ComposerHandle>;
  text: string;
  attachments: StagedAttachment[];
  batchErrors: string[];
  isSending: boolean;
  onTextChange: (value: string) => void;
  onAddFiles: (files: File[]) => void;
  onRemoveAttachment: (id: string) => void;
  onOpenCamera: () => void;
  onSubmit: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

function isCoarsePointerDevice(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(pointer: coarse)").matches;
}

export function Composer({
  ref,
  text,
  attachments,
  batchErrors,
  isSending,
  onTextChange,
  onAddFiles,
  onRemoveAttachment,
  onOpenCamera,
  onSubmit,
  textareaRef: externalTextareaRef,
}: ComposerProps) {
  const inputId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const internalTextareaRef = useRef<HTMLTextAreaElement>(null);
  const textareaRef = externalTextareaRef ?? internalTextareaRef;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    isRecording,
    elapsedSeconds,
    error: recorderError,
    startRecording,
    stopRecording,
    cancelRecording,
    clearError: clearRecorderError,
  } = useAudioRecorder((wavFile) => {
    onAddFiles([wavFile]);
  });

  useImperativeHandle(
    ref,
    () => ({
      startRecording: () => {
        if (!isSending && !isRecording) {
          void startRecording();
        }
      },
      focusInput: () => {
        textareaRef.current?.focus();
      },
    }),
    [isRecording, isSending, startRecording, textareaRef]
  );

  const validFilesCount = attachments.filter((a) => !a.error).length;
  const hasInvalidFiles = attachments.some((a) => Boolean(a.error));
  const isOverLimit = text.length > MAX_TEXT_LENGTH;
  const canSend =
    !isSending &&
    !isOverLimit &&
    !hasInvalidFiles &&
    (text.trim().length > 0 || validFilesCount > 0);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSend) return;
    onSubmit();
    textareaRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      // On mobile (touch devices), Enter inserts a newline; send via button
      if (isCoarsePointerDevice()) {
        return;
      }
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      if (canSend) {
        formRef.current?.requestSubmit();
      }
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedFiles = Array.from(event.clipboardData.files);
    if (pastedFiles.length > 0) {
      event.preventDefault();
      onAddFiles(pastedFiles);
    }
  };

  const handleStopRecording = async () => {
    const file = await stopRecording();
    if (file) {
      onAddFiles([file]);
    }
  };

  // Focus textarea after sending finishes
  const prevSendingRef = useRef(isSending);
  useEffect(() => {
    if (prevSendingRef.current && !isSending) {
      textareaRef.current?.focus();
    }
    prevSendingRef.current = isSending;
  }, [isSending, textareaRef]);

  return (
    <div className="z-20 flex shrink-0 flex-col">
      {recorderError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 border-t border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] px-3 py-2 text-[12.5px] font-medium text-[var(--accent-warm)]"
        >
          <span>{recorderError}</span>
          <button
            type="button"
            onClick={clearRecorderError}
            aria-label="Cerrar aviso de micrófono"
            className="flex size-6 shrink-0 items-center justify-center rounded-pill hover:bg-black/10"
          >
            <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}

      <AttachmentList
        items={attachments}
        batchErrors={batchErrors}
        onRemove={onRemoveAttachment}
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={FILE_INPUT_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length > 0) {
            onAddFiles(picked);
          }
          e.target.value = "";
        }}
      />

      <form
        ref={formRef}
        onSubmit={handleFormSubmit}
        className="flex items-end gap-1.5 border-t border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-2.5 py-2.5"
      >
        {isRecording ? (
          <RecordButton
            isRecording={isRecording}
            elapsedSeconds={elapsedSeconds}
            disabled={isSending}
            onStart={() => void startRecording()}
            onStop={() => void handleStopRecording()}
            onCancel={cancelRecording}
          />
        ) : (
          <>
            {/* Attach file button */}
            <button
              type="button"
              disabled={isSending}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Adjuntar archivo"
              className="btn-press mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-bot)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
            >
              <Plus className="size-5" strokeWidth={1.9} aria-hidden="true" />
            </button>

            {/* Growing textarea + camera icon */}
            <div className="flex min-h-[40px] min-w-0 flex-1 flex-col justify-center rounded-input border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1 transition-colors focus-within:border-[var(--accent-bot)] focus-within:bg-[var(--surface-chrome)]">
              <div className="flex items-center gap-1.5">
                <label htmlFor={inputId} className="sr-only">
                  Escribí tus ingredientes
                </label>
                <textarea
                  ref={textareaRef}
                  id={inputId}
                  rows={1}
                  value={text}
                  onChange={(e) => onTextChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onPaste={handlePaste}
                  placeholder="Escribí tus ingredientes…"
                  className="chat-composer-textarea bg-transparent py-0.5 flex items-center text-[14.5px] leading-[1.35] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />

                {/* Literal live camera button */}
                <button
                  type="button"
                  disabled={isSending}
                  onClick={onOpenCamera}
                  aria-label="Sacar foto"
                  className="btn-press -mr-1 flex size-8 shrink-0 items-center justify-center rounded-pill text-[var(--ink-secondary)] hover:bg-black/[0.06] hover:text-[var(--ink-primary)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
                >
                  <Camera
                    className="size-[18px]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {text.length > 1800 && (
                <div
                  className={`mt-1 text-right text-[11px] font-semibold tabular-nums ${
                    isOverLimit
                      ? "text-[var(--accent-warm)]"
                      : "text-[var(--ink-muted)]"
                  }`}
                >
                  {text.length} / {MAX_TEXT_LENGTH}
                </div>
              )}
            </div>

            {/* Voice record button (WAV 16kHz) */}
            <RecordButton
              isRecording={isRecording}
              elapsedSeconds={elapsedSeconds}
              disabled={isSending}
              onStart={() => void startRecording()}
              onStop={() => void handleStopRecording()}
              onCancel={cancelRecording}
            />

            {/* Submit button */}
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Enviar"
              className="btn-press mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-pill bg-[var(--accent-bot)] text-white shadow-sm hover:bg-[var(--accent-bot-hover)] disabled:cursor-default disabled:bg-[var(--surface-desk-elevated)] disabled:text-[var(--ink-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
            >
              <Send
                className="size-[16px] translate-x-[0.5px]"
                strokeWidth={1.85}
                aria-hidden="true"
              />
            </button>
          </>
        )}
      </form>
    </div>
  );
}
