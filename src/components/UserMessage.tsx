import React from "react";
import type { AttachmentPreview } from "@/api/types";

interface UserMessageProps {
  text: string;
  attachments: AttachmentPreview[];
  time?: string;
  isFirstInGroup?: boolean;
}

function AttachmentIcon({ kind }: { kind: AttachmentPreview["kind"] }) {
  if (kind === "video") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="size-4 shrink-0"
        aria-hidden="true"
      >
        <rect
          x="2.5"
          y="4.5"
          width="11"
          height="11"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M13.5 8.2L17.5 6V14L13.5 11.8V8.2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "audio") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="size-4 shrink-0"
        aria-hidden="true"
      >
        <rect
          x="7"
          y="2.5"
          width="6"
          height="9.5"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M4.5 9.8C4.5 12.8 7 15 10 15C13 15 15.5 12.8 15.5 9.8M10 15V17.8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className="size-4 shrink-0"
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="4"
        width="15"
        height="12"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="7" cy="8.5" r="1.4" fill="currentColor" />
      <path
        d="M4.5 14L8.5 10.5L11.5 13L13.5 11.2L16 14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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
          isFirstInGroup ? "rounded-2xl rounded-tr-[5px]" : "rounded-2xl"
        }`}
      >
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-col gap-2">
            {attachments.map((att, idx) => (
              <div key={`${att.name}-${idx}`}>
                {att.kind === "image" && att.url ? (
                  <div className="overflow-hidden rounded-xl border border-black/10 bg-black/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={att.url}
                      alt={att.name}
                      className="max-h-52 w-full object-cover"
                    />
                  </div>
                ) : att.kind === "video" && att.url ? (
                  <div className="overflow-hidden rounded-xl border border-black/10 bg-black">
                    <video
                      src={att.url}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-52 w-full"
                    />
                  </div>
                ) : att.kind === "audio" && att.url ? (
                  <audio
                    src={att.url}
                    controls
                    preload="metadata"
                    className="h-10 w-full min-w-[210px]"
                  />
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--bubble-out-border)] bg-black/[0.04] px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)]">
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
            <svg
              viewBox="0 0 18 12"
              fill="none"
              className="h-[11px] w-[16px] shrink-0 text-[var(--tick-read)]"
              aria-hidden="true"
            >
              <path
                d="M1.5 6.4L4.7 9.6L11.2 2.4"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M6.4 6.4L9.6 9.6L16.1 2.4"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
