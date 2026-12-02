"use client";

import React, { useId, useState } from "react";
import type { Recipe } from "../types";

interface RecipeCardProps {
  recipe: Recipe;
  defaultCollapsed?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (recipe: Recipe) => void;
}

function formatRecipeAsText(recipe: Recipe): string {
  const meta: string[] = [];
  if (recipe.timeMinutes !== null) meta.push(`${recipe.timeMinutes} min`);
  if (recipe.difficulty) meta.push(recipe.difficulty);
  if (recipe.servings !== null) {
    meta.push(
      recipe.servings === 1 ? "1 porción" : `${recipe.servings} porciones`
    );
  }

  const lines: string[] = [recipe.name];
  if (recipe.healthyAlternative) lines.push("Opción más saludable");
  if (meta.length > 0) lines.push(meta.join(" · "));
  if (recipe.description) lines.push(recipe.description);

  if (recipe.nutrition) {
    const nutParts: string[] = [];
    if (recipe.nutrition.calories !== null) {
      nutParts.push(`${recipe.nutrition.calories} kcal`);
    }
    if (recipe.nutrition.carbsGrams !== null) {
      nutParts.push(`${recipe.nutrition.carbsGrams} g carbos`);
    }
    if (recipe.nutrition.proteinGrams !== null) {
      nutParts.push(`${recipe.nutrition.proteinGrams} g proteína`);
    }
    if (nutParts.length > 0) {
      lines.push(`Nutrición por porción (aprox.): ${nutParts.join(" · ")}`);
    }
    if (recipe.nutrition.taccNote) {
      lines.push(recipe.nutrition.taccNote);
    } else if (recipe.nutrition.glutenFree !== null) {
      lines.push(recipe.nutrition.glutenFree ? "Sin TACC" : "Con TACC");
    }
  }

  if (recipe.usedIngredients.length > 0) {
    lines.push("", "Tenés:");
    for (const item of recipe.usedIngredients) {
      lines.push(`- ${item}`);
    }
  }

  if (recipe.missingIngredients.length > 0) {
    lines.push("", "Te falta:");
    for (const item of recipe.missingIngredients) {
      lines.push(`- ${item}`);
    }
  } else {
    lines.push("", "¡Tenés todo!");
  }

  lines.push("", "Pasos:");
  recipe.steps.forEach((step, idx) => {
    lines.push(`${idx + 1}. ${step}`);
  });

  return lines.join("\n");
}

export function RecipeCard({
  recipe,
  defaultCollapsed = false,
  isFavorite = false,
  onToggleFavorite,
}: RecipeCardProps) {
  const cardId = useId();
  const [stepsExpanded, setStepsExpanded] = useState(!defaultCollapsed);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatRecipeAsText(recipe));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const hasBadges =
    recipe.timeMinutes !== null ||
    Boolean(recipe.difficulty) ||
    recipe.servings !== null;

  const nutrition = recipe.nutrition;
  const hasMacros =
    nutrition !== null &&
    (nutrition.calories !== null ||
      nutrition.carbsGrams !== null ||
      nutrition.proteinGrams !== null);
  const hasTacc =
    nutrition !== null &&
    (nutrition.glutenFree !== null || Boolean(nutrition.taccNote));
  const showNutrition = hasMacros || hasTacc;
  const taccBadgeLabel =
    nutrition?.glutenFree === true
      ? "Sin TACC"
      : nutrition?.glutenFree === false
        ? "Con TACC"
        : null;
  const showTaccNote =
    Boolean(nutrition?.taccNote) &&
    nutrition?.taccNote?.trim().toLowerCase() !==
      taccBadgeLabel?.toLowerCase();

  return (
    <article className="mt-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[var(--ink-primary)]">
      {recipe.healthyAlternative && (
        <div className="mb-1.5">
          <span className="inline-block rounded-full border border-[var(--bubble-out-border)] bg-[var(--bubble-out)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--ink-primary)]">
            Opción más saludable
          </span>
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[15px] font-bold leading-snug text-[var(--ink-primary)]">
          {recipe.name}
        </h3>

        <div className="flex shrink-0 items-center gap-1.5">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(recipe)}
              aria-pressed={isFavorite}
              aria-label={
                isFavorite
                  ? `Quitar ${recipe.name} de favoritas`
                  : `Guardar ${recipe.name} en favoritas`
              }
              title={isFavorite ? "Quitar de favoritas" : "Guardar en favoritas"}
              className={`flex size-7 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)] ${
                isFavorite
                  ? "border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] text-[var(--accent-warm)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-chrome)] text-[var(--ink-muted)] hover:border-[var(--accent-warm-border)] hover:text-[var(--accent-warm)]"
              }`}
            >
              <svg
                viewBox="0 0 20 20"
                fill={isFavorite ? "currentColor" : "none"}
                className="size-4"
                aria-hidden="true"
              >
                <path
                  d="M10 16.5C10 16.5 3.5 12.4 3.5 7.6C3.5 5.3 5.2 3.5 7.3 3.5C8.6 3.5 9.5 4.2 10 5.1C10.5 4.2 11.4 3.5 12.7 3.5C14.8 3.5 16.5 5.3 16.5 7.6C16.5 12.4 10 16.5 10 16.5Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copiar receta ${recipe.name}`}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-bot)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            {copied ? "¡Copiada!" : "Copiar receta"}
          </button>
        </div>
      </div>

      {hasBadges && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {recipe.timeMinutes !== null && (
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[12px] font-semibold text-[var(--accent-bot)]">
              {recipe.timeMinutes} min
            </span>
          )}
          {recipe.difficulty && (
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[12px] font-medium text-[var(--ink-secondary)]">
              {recipe.difficulty}
            </span>
          )}
          {recipe.servings !== null && (
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[12px] font-medium text-[var(--ink-secondary)]">
              {recipe.servings === 1
                ? "1 porción"
                : `${recipe.servings} porciones`}
            </span>
          )}
        </div>
      )}

      {recipe.description && (
        <p className="mt-2 text-[13.5px] leading-snug text-[var(--ink-secondary)]">
          {recipe.description}
        </p>
      )}

      {showNutrition && nutrition && (
        <div className="mt-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-2.5 py-2">
          {hasMacros && (
            <div>
              <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                Aprox. por porción
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {nutrition.calories !== null && (
                  <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[12px] font-semibold tabular-nums text-[var(--ink-primary)]">
                    {nutrition.calories} kcal
                  </span>
                )}
                {nutrition.carbsGrams !== null && (
                  <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[12px] font-medium tabular-nums text-[var(--ink-secondary)]">
                    {nutrition.carbsGrams} g carbos
                  </span>
                )}
                {nutrition.proteinGrams !== null && (
                  <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[12px] font-medium tabular-nums text-[var(--ink-secondary)]">
                    {nutrition.proteinGrams} g proteína
                  </span>
                )}
              </div>
            </div>
          )}

          {hasTacc && (
            <div
              className={`flex flex-wrap items-center gap-1.5 ${
                hasMacros ? "mt-2 border-t border-[var(--border-hairline)] pt-2" : ""
              }`}
            >
              {taccBadgeLabel && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${
                    nutrition.glutenFree
                      ? "border border-[var(--bubble-out-border)] bg-[var(--bubble-out)] text-[var(--ink-primary)]"
                      : "border border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] text-[var(--accent-warm)]"
                  }`}
                >
                  {taccBadgeLabel}
                </span>
              )}
              {showTaccNote && (
                <span className="text-[12px] leading-snug text-[var(--ink-secondary)]">
                  {nutrition.taccNote}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {recipe.usedIngredients.length > 0 && (
        <div className="mt-2.5">
          <p className="text-[12px] font-bold text-[var(--ink-primary)]">
            Tenés
          </p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {recipe.usedIngredients.map((item, index) => (
              <li
                key={`${cardId}-used-${index}-${item}`}
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-2 py-0.5 text-[12px] text-[var(--ink-primary)]"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-2.5">
        {recipe.missingIngredients.length === 0 ? (
          <p className="inline-block rounded-md bg-[var(--bubble-out)] px-2.5 py-0.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
            ¡Tenés todo!
          </p>
        ) : (
          <div>
            <p className="text-[12px] font-bold text-[var(--accent-warm)]">
              Te falta
            </p>
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {recipe.missingIngredients.map((item, index) => (
                <li
                  key={`${cardId}-missing-${index}-${item}`}
                  className="rounded-md border border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] px-2 py-0.5 text-[12px] font-medium text-[var(--accent-warm)]"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Steps */}
      <div className="mt-3 border-t border-[var(--border-hairline)] pt-2.5">
        {stepsExpanded ? (
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-bold text-[var(--ink-primary)]">
                Pasos
              </p>
              {defaultCollapsed && (
                <button
                  type="button"
                  onClick={() => setStepsExpanded(false)}
                  className="text-[12px] font-semibold text-[var(--accent-bot)] hover:underline"
                >
                  Ocultar pasos
                </button>
              )}
            </div>
            <ol className="mt-1.5 space-y-1.5 text-[13.5px] leading-[1.45] text-[var(--ink-primary)]">
              {recipe.steps.map((step, index) => (
                <li key={`${cardId}-step-${index}-${step}`} className="flex gap-2">
                  <span className="font-bold tabular-nums text-[var(--accent-bot)]">
                    {index + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setStepsExpanded(true)}
            className="text-[13px] font-semibold text-[var(--accent-bot)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            Ver pasos ({recipe.steps.length})
          </button>
        )}
      </div>
    </article>
  );
}
