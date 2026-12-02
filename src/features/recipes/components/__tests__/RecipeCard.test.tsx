import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Recipe } from "../../types";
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
      healthyAlternative: false,
    };

    render(<RecipeCard recipe={recipe} />);

    expect(screen.getByText("Tortilla simple")).toBeInTheDocument();
    expect(screen.getByText("¡Tenés todo!")).toBeInTheDocument();
    expect(screen.queryByText(/min/)).not.toBeInTheDocument();
    expect(screen.queryByText(/porci/)).not.toBeInTheDocument();
    expect(screen.queryByText("Te falta")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Opción más saludable")
    ).not.toBeInTheDocument();
  });

  it("muestra etiqueta de alternativa saludable y permite marcar favorita", async () => {
    const user = userEvent.setup();
    const onToggleFavorite = vi.fn();
    const recipe: Recipe = {
      name: "Arroz con pollo al horno",
      description: "Bien rendidor",
      timeMinutes: 40,
      difficulty: "media",
      servings: 4,
      usedIngredients: ["Arroz", "Pollo"],
      missingIngredients: ["Azafrán"],
      steps: ["Dorar el pollo", "Sumar arroz y caldo"],
      healthyAlternative: true,
    };

    render(
      <RecipeCard
        recipe={recipe}
        defaultCollapsed
        isFavorite={false}
        onToggleFavorite={onToggleFavorite}
      />
    );

    expect(screen.getByText("Opción más saludable")).toBeInTheDocument();
    expect(screen.getByText("40 min")).toBeInTheDocument();
    expect(screen.getByText("media")).toBeInTheDocument();
    expect(screen.getByText("4 porciones")).toBeInTheDocument();
    expect(screen.getByText("Te falta")).toBeInTheDocument();
    expect(screen.getByText("Azafrán")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Ver pasos/i })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Guardar Arroz con pollo al horno en favoritas/i })
    );
    expect(onToggleFavorite).toHaveBeenCalledWith(recipe);
  });
});
