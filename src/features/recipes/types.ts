export interface NutritionInfo {
  calories: number | null;
  carbsGrams: number | null;
  proteinGrams: number | null;
  glutenFree: boolean | null;
  taccNote: string | null;
}

export interface PlateBalance {
  veggiesAndFiber: boolean | null;
  protein: boolean | null;
  carbs: boolean | null;
  healthyFats: boolean | null;
  pairingTip: string | null;
}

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
  nutrition: NutritionInfo | null;
  plateBalance?: PlateBalance | null;
}

export interface FavoriteRecipe {
  id: string;
  recipe: Recipe;
  savedAt: number;
  withoutUserIngredients?: boolean;
}
