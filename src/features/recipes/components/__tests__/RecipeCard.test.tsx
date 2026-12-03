import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Recipe } from "../../types";
import { RecipeCard } from "../RecipeCard";

describe("RecipeCard", () => {
  it("oculta badges nulos, nutrición nula y muestra '¡Tenés todo!' sin faltantes", () => {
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
      nutrition: null,
    };

    render(<RecipeCard recipe={recipe} />);

    expect(screen.getByText("Tortilla simple")).toBeInTheDocument();
    expect(screen.getByText("¡Tenés todo!")).toBeInTheDocument();
    // Lo que usa la receta va con sus cantidades: es lo que usás, no lo que tenés.
    expect(screen.getByText("Usás")).toBeInTheDocument();
    expect(screen.getByText("3 huevos")).toBeInTheDocument();
    expect(screen.queryByText("Tenés")).not.toBeInTheDocument();
    expect(screen.queryByText(/min/)).not.toBeInTheDocument();
    expect(screen.queryByText(/porci/)).not.toBeInTheDocument();
    expect(screen.queryByText("Te falta")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Opción más saludable")
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/kcal/)).not.toBeInTheDocument();
    expect(screen.queryByText(/TACC/)).not.toBeInTheDocument();
  });

  it("muestra alternativa saludable, nutrición parcial/completa, TACC y permite marcar favorita", async () => {
    const user = userEvent.setup();
    const onToggleFavorite = vi.fn();
    const recipe: Recipe = {
      name: "Milanesas al horno con papas al horno",
      description: "Bien rendidor",
      timeMinutes: 40,
      difficulty: "media",
      servings: 4,
      usedIngredients: ["Carne", "Papas"],
      missingIngredients: ["Pan rallado"],
      steps: ["Empanar", "Hornear"],
      healthyAlternative: true,
      nutrition: {
        calories: 490,
        carbsGrams: 52,
        proteinGrams: 36,
        glutenFree: false,
        taccNote: "Con TACC (lleva pan rallado)",
      },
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
    expect(screen.getByText("490 kcal")).toBeInTheDocument();
    expect(screen.getByText("52 g carbos")).toBeInTheDocument();
    expect(screen.getByText("36 g proteína")).toBeInTheDocument();
    expect(screen.getByText("Con TACC")).toBeInTheDocument();
    expect(
      screen.getByText("Con TACC (lleva pan rallado)")
    ).toBeInTheDocument();
    expect(screen.getByText("Te falta")).toBeInTheDocument();
    expect(screen.getByText("Pan rallado")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: /Guardar Milanesas al horno con papas al horno en favoritas/i,
      })
    );
    expect(onToggleFavorite).toHaveBeenCalledWith(recipe);
  });

  it("tolera campos nutricionales individuales en null y muestra Sin TACC", () => {
    const recipe: Recipe = {
      name: "Ensalada tibia",
      description: null,
      timeMinutes: 15,
      difficulty: "fácil",
      servings: 2,
      usedIngredients: ["Garbanzos"],
      missingIngredients: [],
      steps: ["Mezclar"],
      healthyAlternative: false,
      nutrition: {
        calories: 320,
        carbsGrams: null,
        proteinGrams: null,
        glutenFree: true,
        taccNote:
          "Sin TACC (verificá el logo Sin TACC en los productos envasados)",
      },
    };

    render(<RecipeCard recipe={recipe} />);

    expect(screen.getByText("320 kcal")).toBeInTheDocument();
    expect(screen.queryByText(/carbos/)).not.toBeInTheDocument();
    expect(screen.queryByText(/proteína/)).not.toBeInTheDocument();
    expect(screen.getByText("Sin TACC")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Sin TACC (verificá el logo Sin TACC en los productos envasados)"
      )
    ).toBeInTheDocument();
  });

  it("muestra 'Vas a necesitar' y oculta 'Te falta' y '¡Tenés todo!' cuando se pide un plato sin ingredientes propios", () => {
    const recipe: Recipe = {
      name: "Pizza casera",
      description: null,
      timeMinutes: 60,
      difficulty: "fácil",
      servings: 4,
      usedIngredients: ["500 g de harina", "300 g de muzzarella"],
      missingIngredients: [],
      steps: ["Amasar", "Hornear"],
      healthyAlternative: false,
      nutrition: null,
    };

    render(<RecipeCard recipe={recipe} withoutUserIngredients />);

    expect(screen.getByText("Vas a necesitar")).toBeInTheDocument();
    expect(screen.queryByText("Usás")).not.toBeInTheDocument();
    expect(screen.queryByText("Te falta")).not.toBeInTheDocument();
    expect(screen.queryByText("¡Tenés todo!")).not.toBeInTheDocument();
    expect(screen.queryByText("Balance del plato")).not.toBeInTheDocument();
  });

  it("renderiza los pilares de plateBalance (ocultando null) y el pairingTip", () => {
    const recipe: Recipe = {
      name: "Milanesas al horno",
      description: null,
      timeMinutes: 35,
      difficulty: "fácil",
      servings: 2,
      usedIngredients: ["Carne", "Papas"],
      missingIngredients: [],
      steps: ["Hornear"],
      healthyAlternative: false,
      nutrition: null,
      plateBalance: {
        veggiesAndFiber: false,
        protein: true,
        carbs: true,
        healthyFats: null,
        pairingTip:
          "Sumale una ensalada rápida de tomate y lechuga con aceite de oliva.",
      },
    };

    render(<RecipeCard recipe={recipe} />);

    expect(screen.getByText("Balance del plato")).toBeInTheDocument();
    expect(screen.getByText("Verduras y fibra")).toBeInTheDocument();
    expect(screen.getByText("Proteína")).toBeInTheDocument();
    expect(screen.getByText("Carbohidratos")).toBeInTheDocument();
    expect(screen.queryByText("Grasas saludables")).not.toBeInTheDocument();
    expect(screen.queryByText("Plato completo")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Sumale una ensalada rápida de tomate y lechuga con aceite de oliva."
      )
    ).toBeInTheDocument();
  });

  it("muestra badge 'Plato completo' cuando los 4 pilares son true y pairingTip es null", () => {
    const recipe: Recipe = {
      name: "Bowl completo",
      description: null,
      timeMinutes: 20,
      difficulty: "fácil",
      servings: 2,
      usedIngredients: ["Arroz", "Pollo", "Palta", "Brócoli"],
      missingIngredients: [],
      steps: ["Armar el bowl"],
      healthyAlternative: true,
      nutrition: null,
      plateBalance: {
        veggiesAndFiber: true,
        protein: true,
        carbs: true,
        healthyFats: true,
        pairingTip: null,
      },
    };

    render(<RecipeCard recipe={recipe} />);

    expect(screen.getByText("Balance del plato")).toBeInTheDocument();
    expect(screen.getByText("Plato completo")).toBeInTheDocument();
    expect(screen.getByText("Verduras y fibra")).toBeInTheDocument();
    expect(screen.getByText("Proteína")).toBeInTheDocument();
    expect(screen.getByText("Carbohidratos")).toBeInTheDocument();
    expect(screen.getByText("Grasas saludables")).toBeInTheDocument();
  });
});
