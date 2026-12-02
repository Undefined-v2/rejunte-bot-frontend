"use client";

import { ChevronLeft, Heart } from "lucide-react";
import React from "react";
import type { FavoriteRecipe, Recipe } from "../types";
import { RecipeCard } from "./RecipeCard";

interface FavoritesViewProps {
  favorites: FavoriteRecipe[];
  onBackToChats: () => void;
  onToggleFavorite: (recipe: Recipe, withoutUserIngredients?: boolean) => void;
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
            className="flex size-9 shrink-0 items-center justify-center rounded-pill text-[var(--accent-bot)] transition-colors hover:bg-black/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            <ChevronLeft className="size-5" strokeWidth={2} aria-hidden="true" />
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
            <div className="flex size-12 items-center justify-center rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-chrome)] text-[var(--ink-muted)]">
              <Heart className="size-5" strokeWidth={1.75} aria-hidden="true" />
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
                withoutUserIngredients={Boolean(fav.withoutUserIngredients)}
                isFavorite
                onToggleFavorite={(r) =>
                  onToggleFavorite(r, Boolean(fav.withoutUserIngredients))
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
