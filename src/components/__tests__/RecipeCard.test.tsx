import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Recipe } from "@/api/types";
import { RecipeCard } from "../RecipeCard";

describe("RecipeCard", () => {
  it("oculta los badges nulos y muestra '¡Tenés todo!' sin faltantes", () => {
    const recipe: Recipe = {
      name: "Tortilla simple",
      description: null,
      timeMinutes: null,
      difficulty: null,
      servings: null,
      usedIngredients: ["3 huevos", "2 papas"],
      missingIngredients: [],
      steps: ["Pelar papas", "Cocinar en sartén"],
    };

    render(<RecipeCard recipe={recipe} />);

    expect(screen.getByText("Tortilla simple")).toBeInTheDocument();
    expect(screen.getByText("¡Tenés todo!")).toBeInTheDocument();
    expect(screen.queryByText(/min/)).not.toBeInTheDocument();
    expect(screen.queryByText(/porci/)).not.toBeInTheDocument();
    expect(screen.queryByText("Te falta")).not.toBeInTheDocument();
  });

  it("muestra badges presentes y los ingredientes faltantes", () => {
    const recipe: Recipe = {
      name: "Arroz con pollo",
      description: "Bien rendidor",
      timeMinutes: 40,
      difficulty: "media",
      servings: 4,
      usedIngredients: ["Arroz", "Pollo"],
      missingIngredients: ["Azafrán"],
      steps: ["Dorar el pollo", "Sumar arroz y caldo"],
    };

    render(<RecipeCard recipe={recipe} defaultCollapsed />);

    expect(screen.getByText("40 min")).toBeInTheDocument();
    expect(screen.getByText("media")).toBeInTheDocument();
    expect(screen.getByText("4 porciones")).toBeInTheDocument();
    expect(screen.getByText("Te falta")).toBeInTheDocument();
    expect(screen.getByText("Azafrán")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ver pasos/i })).toBeInTheDocument();
  });
});
