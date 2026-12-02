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
    <div className="mt-2.5">
      <p className="text-[12px] font-semibold text-[var(--ink-muted)]">
        Detecté:
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {ingredients.map((item, index) => (
          <span
            key={`${listId}-${index}-${item}`}
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--ink-primary)]"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
