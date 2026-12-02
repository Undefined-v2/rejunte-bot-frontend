export interface Recipe {
  name: string;
  description: string | null;
  timeMinutes: number | null;
  difficulty: string | null;
  servings: number | null;
  usedIngredients: string[];
  missingIngredients: string[];
  steps: string[];
  healthyAlternative: boolean;
}

export interface FavoriteRecipe {
  id: string;
  recipe: Recipe;
  savedAt: number;
}
