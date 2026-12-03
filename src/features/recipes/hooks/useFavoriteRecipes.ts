"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getRecipeFavoriteId,
  loadFavoritesStorage,
  saveFavoritesStorage,
} from "../lib/favoritesStorage";
import type { FavoriteRecipe, Recipe } from "../types";

const EMPTY_FAVORITES: FavoriteRecipe[] = [];

let cachedFavorites: FavoriteRecipe[] | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function getClientSnapshot(): FavoriteRecipe[] {
  if (cachedFavorites === null) {
    cachedFavorites = loadFavoritesStorage();
  }
  return cachedFavorites;
}

function getServerSnapshot(): FavoriteRecipe[] {
  return EMPTY_FAVORITES;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = () => {
    cachedFavorites = loadFavoritesStorage();
    notifyListeners();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function updateFavorites(updater: (prev: FavoriteRecipe[]) => FavoriteRecipe[]) {
  const next = updater(getClientSnapshot());
  cachedFavorites = next;
  saveFavoritesStorage(next);
  notifyListeners();
}

export function useFavoriteRecipes() {
  const favorites = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const isFavorite = useCallback(
    (recipe: Recipe): boolean => {
      const id = getRecipeFavoriteId(recipe);
      return favorites.some((fav) => fav.id === id);
    },
    [favorites]
  );

  const toggleFavorite = useCallback(
    (recipe: Recipe, withoutUserIngredients = false) => {
      const id = getRecipeFavoriteId(recipe);
      updateFavorites((prev) => {
        const exists = prev.some((fav) => fav.id === id);
        if (exists) {
          return prev.filter((fav) => fav.id !== id);
        }
        // Save an independent copy so deleting any conversation never affects favorites
        const copy: Recipe = {
          ...recipe,
          usedIngredients: [...recipe.usedIngredients],
          missingIngredients: [...recipe.missingIngredients],
          steps: [...recipe.steps],
          nutrition: recipe.nutrition ? { ...recipe.nutrition } : null,
          plateBalance: recipe.plateBalance ? { ...recipe.plateBalance } : null,
        };
        return [
          {
            id,
            recipe: copy,
            savedAt: Date.now(),
            withoutUserIngredients,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const removeFavorite = useCallback((id: string) => {
    updateFavorites((prev) => prev.filter((fav) => fav.id !== id));
  }, []);

  return {
    favorites,
    isFavorite,
    toggleFavorite,
    removeFavorite,
  };
}
