"use client";

import { AlertCircle, X } from "lucide-react";
import React from "react";
import { AudioPlayer } from "@/features/media";
import type { AttachmentKind } from "../../types";

export interface StagedAttachment {
  id: string;
  file: File;
  kind: AttachmentKind | null;
  previewUrl: string | null;
  error: string | null;
}

interface AttachmentListProps {
  items: StagedAttachment[];
  batchErrors: string[];
  onRemove: (id: string) => void;
}

export function AttachmentList({
  items,
  batchErrors,
  onRemove,
}: AttachmentListProps) {
  if (items.length === 0 && batchErrors.length === 0) {
    return null;
  }

  return (
    <div className="z-20 flex shrink-0 flex-col gap-2 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2">
      {batchErrors.map((err, index) => (
        <p
          key={`${index}-${err}`}
          role="alert"
          className="text-[12.5px] font-medium text-[var(--accent-warm)]"
        >
          {err}
        </p>
      ))}

      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={`flex items-center justify-between gap-2.5 rounded-card border px-2.5 py-2 ${
                item.error
                  ? "border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-chrome)]"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {item.kind === "image" && item.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="size-10 shrink-0 rounded-control border border-black/15 object-cover"
                  />
                ) : item.kind === "video" && item.previewUrl ? (
                  <video
                    src={item.previewUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="size-10 shrink-0 rounded-control bg-black object-cover"
                  />
                ) : item.kind === "audio" && item.previewUrl ? (
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate text-[11.5px] font-semibold text-[var(--ink-muted)]">
                      {item.file.name}
                    </span>
                    <AudioPlayer
                      src={item.previewUrl}
                      label={item.file.name}
                      compact
                    />
                  </div>
                ) : (
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-[var(--surface-subtle)] text-[var(--accent-warm)]">
                    <AlertCircle
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                )}

                {!(item.kind === "audio" && item.previewUrl) && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-[var(--ink-primary)]">
                      {item.file.name}
                    </p>
                    {item.error ? (
                      <p className="text-[11.5px] leading-snug font-medium text-[var(--accent-warm)]">
                        {item.error}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {(item.file.size / (1024 * 1024)).toFixed(1)} MB
                      </p>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`Quitar ${item.file.name}`}
                className="btn-press flex size-9 shrink-0 items-center justify-center rounded-pill text-[var(--ink-secondary)] hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
              >
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
