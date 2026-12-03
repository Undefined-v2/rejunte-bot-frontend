import React, { useId } from "react";

interface IngredientChipsProps {
  ingredients: string[];
}

export function IngredientChips({ ingredients }: IngredientChipsProps) {
  const listId = useId();

  if (ingredients.length === 0) {
    return null;
  }

  return (
    <div className="mt-3">
      <p className="text-[13.5px] font-semibold text-[var(--ink-muted)]">
        Tenés:
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {ingredients.map((item, index) => (
          <span
            key={`${listId}-${index}-${item}`}
            className="rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-0.5 text-[13.5px] font-medium text-[var(--ink-primary)] first-letter:uppercase"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
