"use client";

import { Camera, MessageSquareText } from "lucide-react";
import Image from "next/image";
import React from "react";
import rejunteLogo from "@/assets/img/rejunte-logo.webp";

interface EmptyStateProps {
  onSelectExample: (text: string) => void;
  onOpenCamera: () => void;
}

const TEXT_EXAMPLES = [
  "Tengo huevos, papas y cebolla",
  "Algo rápido con lo que hay en la heladera",
  "Tengo arroz, atún y medio limón",
];

export function EmptyState({
  onSelectExample,
  onOpenCamera,
}: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-[330px] flex-col items-center py-6 text-center">
      <Image
        src={rejunteLogo}
        alt="Rejunte"
        priority
        className="h-9 w-auto dark:brightness-0 dark:invert"
      />

      <h2 className="mt-4 font-serif text-[26px] font-medium leading-tight text-[var(--ink-primary)]">
        ¿Qué tenés hoy en casa?
      </h2>

      <p className="mt-2.5 text-[15.5px] leading-relaxed text-[var(--ink-secondary)]">
        Mandá una foto de la heladera, un video, un audio o escribime qué
        ingredientes tenés y te armo recetas posibles.
      </p>

      {/* Primary action */}
      <button
        type="button"
        onClick={onOpenCamera}
        className="btn-press mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-card bg-[var(--accent-bot)] px-4 py-3 text-[15.5px] font-semibold text-white shadow-sm hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
      >
        <Camera className="size-[19px]" strokeWidth={1.75} aria-hidden="true" />
        Sacá una foto de tu heladera
      </button>

      {/* Secondary text starters */}
      <div className="mt-5 w-full">
        <p className="mb-2 text-left text-[13.5px] font-semibold text-[var(--ink-muted)]">
          O probá escribiendo:
        </p>
        <div className="flex flex-col gap-2">
          {TEXT_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onSelectExample(example)}
              className="btn-press flex min-h-11 w-full items-center gap-2.5 rounded-card border border-[var(--bubble-in-border)] bg-[var(--bubble-in)] px-3.5 py-2.5 text-left text-[15px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(20,25,22,0.05)] hover:border-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
            >
              <MessageSquareText
                className="size-4 shrink-0 text-[var(--ink-muted)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>“{example}”</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
