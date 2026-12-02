import type { FavoriteRecipe, Recipe } from "../types";

const FAVORITES_STORAGE_KEY = "rejunte_favorite_recipes_v1";

export function getRecipeFavoriteId(recipe: Recipe): string {
  const normalizedName = recipe.name.trim().toLowerCase();
  const firstStep = (recipe.steps[0] ?? "").trim().toLowerCase().slice(0, 48);
  return `${normalizedName}::${firstStep}`;
}

export function loadFavoritesStorage(): FavoriteRecipe[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FavoriteRecipe =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as FavoriteRecipe).id === "string" &&
        typeof (item as FavoriteRecipe).recipe === "object" &&
        (item as FavoriteRecipe).recipe !== null
    );
  } catch {
    return [];
  }
}

export function saveFavoritesStorage(favorites: FavoriteRecipe[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify(favorites)
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
