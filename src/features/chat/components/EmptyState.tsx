"use client";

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
    <div className="mx-auto flex max-w-[320px] flex-col items-center py-6 text-center">
      <Image
        src={rejunteLogo}
        alt="Rejunte"
        priority
        className="h-9 w-auto dark:brightness-0 dark:invert"
      />

      <h2 className="mt-4 font-serif text-[23px] font-medium leading-tight text-[var(--ink-primary)]">
        ¿Qué tenés hoy en casa?
      </h2>

      <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
        Mandá texto, una foto de la heladera, un video o un audio y te armo
        recetas posibles con eso.
      </p>

      <div className="mt-5 flex w-full flex-col gap-2">
        {TEXT_EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => onSelectExample(example)}
            className="w-full rounded-xl border border-[var(--bubble-in-border)] bg-[var(--bubble-in)] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(20,25,22,0.06)] transition-colors hover:border-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            “{example}”
          </button>
        ))}

        <button
          type="button"
          onClick={onOpenCamera}
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-bot)] px-4 py-2.5 text-[14px] font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="size-[18px]"
            aria-hidden="true"
          >
            <path
              d="M3 6.8C3 5.7 3.9 4.8 5 4.8H6.6L7.7 3.4H12.3L13.4 4.8H15C16.1 4.8 17 5.7 17 6.8V14.5C17 15.6 16.1 16.5 15 16.5H5C3.9 16.5 3 15.6 3 14.5V6.8Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle
              cx="10"
              cy="10.6"
              r="2.6"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
          Sacá una foto de tu heladera
        </button>
      </div>
    </div>
  );
}
