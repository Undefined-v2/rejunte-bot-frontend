import { CheckCheck, Image as ImageIcon, Mic, Video } from "lucide-react";
import React from "react";
import { AudioPlayer } from "@/features/media";
import type { AttachmentPreview } from "../types";

interface UserMessageProps {
  text: string;
  attachments: AttachmentPreview[];
  time?: string;
  isFirstInGroup?: boolean;
}

function AttachmentIcon({ kind }: { kind: AttachmentPreview["kind"] }) {
  if (kind === "video") {
    return <Video className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
  if (kind === "audio") {
    return <Mic className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
  return <ImageIcon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
}

export function UserMessage({
  text,
  attachments,
  time,
  isFirstInGroup = true,
}: UserMessageProps) {
  return (
    <div
      className={`animate-bubble-in flex justify-end ${
        isFirstInGroup ? "mt-3" : "mt-1.5"
      }`}
    >
      <div
        className={`relative max-w-[88%] border border-[var(--bubble-out-border)] bg-[var(--bubble-out)] px-3.5 py-2.5 text-[14.5px] leading-[1.45] text-[var(--ink-primary)] shadow-[0_1px_2.5px_rgba(20,25,22,0.1)] ${
          isFirstInGroup
            ? "rounded-bubble rounded-tr-bubble-tail"
            : "rounded-bubble"
        }`}
      >
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-col gap-2">
            {attachments.map((att, idx) => (
              <div key={`${att.name}-${idx}`}>
                {att.kind === "image" && att.url ? (
                  <div className="overflow-hidden rounded-control border border-black/10 bg-black/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={att.url}
                      alt={att.name}
                      className="max-h-52 w-full object-cover"
                    />
                  </div>
                ) : att.kind === "video" && att.url ? (
                  <div className="overflow-hidden rounded-control border border-black/10 bg-black">
                    <video
                      src={att.url}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-52 w-full"
                    />
                  </div>
                ) : att.kind === "audio" && att.url ? (
                  <AudioPlayer src={att.url} label={att.name} />
                ) : (
                  <div className="flex items-center gap-2 rounded-control border border-[var(--bubble-out-border)] bg-black/[0.04] px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)]">
                    <AttachmentIcon kind={att.kind} />
                    <span className="truncate">{att.name}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {text && <p className="whitespace-pre-line break-words">{text}</p>}

        {time && (
          <div className="mt-1.5 flex items-center justify-end gap-1 select-none">
            <span className="text-[11px] font-medium leading-none tabular-nums text-[var(--ink-muted)]">
              {time}
            </span>
            <CheckCheck
              className="size-3.5 shrink-0 text-[var(--tick-read)]"
              strokeWidth={1.9}
              aria-hidden="true"
            />
          </div>
        )}
      </div>
    </div>
  );
}
