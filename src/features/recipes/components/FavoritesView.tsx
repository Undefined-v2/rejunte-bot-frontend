"use client";

import React from "react";
import type { FavoriteRecipe, Recipe } from "../types";
import { RecipeCard } from "./RecipeCard";

interface FavoritesViewProps {
  favorites: FavoriteRecipe[];
  onBackToChats: () => void;
  onToggleFavorite: (recipe: Recipe) => void;
}

export function FavoritesView({
  favorites,
  onBackToChats,
  onToggleFavorite,
}: FavoritesViewProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--surface-chat)]">
      <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-3 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToChats}
            aria-label="Volver a chats"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-[var(--accent-bot)] transition-colors hover:bg-black/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="size-5"
              aria-hidden="true"
            >
              <path
                d="M12.5 4.5L7 10L12.5 15.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div>
            <h1 className="font-serif text-[22px] font-medium leading-tight text-[var(--ink-primary)]">
              Favoritas
            </h1>
            <p className="text-[12px] font-medium text-[var(--ink-muted)]">
              {favorites.length === 0
                ? "Todavía no marcaste ninguna receta"
                : favorites.length === 1
                  ? "1 receta favorita"
                  : `${favorites.length} recetas favoritas`}
            </p>
          </div>
        </div>
      </header>

      <div className="chat-scroller flex-1 overflow-y-auto px-3.5 py-3">
        {favorites.length === 0 ? (
          <div className="mx-auto flex max-w-[280px] flex-col items-center py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-chrome)] text-[var(--ink-muted)]">
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="size-6"
                aria-hidden="true"
              >
                <path
                  d="M10 16.5C10 16.5 3.5 12.4 3.5 7.6C3.5 5.3 5.2 3.5 7.3 3.5C8.6 3.5 9.5 4.2 10 5.1C10.5 4.2 11.4 3.5 12.7 3.5C14.8 3.5 16.5 5.3 16.5 7.6C16.5 12.4 10 16.5 10 16.5Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="mt-3.5 font-serif text-[19px] font-medium text-[var(--ink-primary)]">
              Sin favoritas todavía
            </p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
              Tocá el corazón en cualquier receta del chat para guardarla acá.
              Aunque borres el chat, tus favoritas quedan.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1 pb-2">
            {favorites.map((fav) => (
              <RecipeCard
                key={fav.id}
                recipe={fav.recipe}
                defaultCollapsed={favorites.length > 1}
                isFavorite
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
