"use client";

import { Check, Heart, Lightbulb } from "lucide-react";
import React, { useId, useState } from "react";
import type { Recipe } from "../types";

interface RecipeCardProps {
  recipe: Recipe;
  defaultCollapsed?: boolean;
  withoutUserIngredients?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (recipe: Recipe) => void;
}

function formatRecipeAsText(
  recipe: Recipe,
  withoutUserIngredients: boolean
): string {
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

  if (recipe.plateBalance?.pairingTip) {
    lines.push(`Sugerencia: ${recipe.plateBalance.pairingTip}`);
  }

  if (recipe.usedIngredients.length > 0) {
    lines.push("", withoutUserIngredients ? "Vas a necesitar:" : "Usás:");
    for (const item of recipe.usedIngredients) {
      lines.push(`- ${item}`);
    }
  }

  if (recipe.missingIngredients.length > 0) {
    lines.push("", "Vas a necesitar:");
    for (const item of recipe.missingIngredients) {
      lines.push(`- ${item}`);
    }
  } else if (!withoutUserIngredients) {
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
  withoutUserIngredients = false,
  isFavorite = false,
  onToggleFavorite,
}: RecipeCardProps) {
  const cardId = useId();
  const [stepsExpanded, setStepsExpanded] = useState(!defaultCollapsed);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        formatRecipeAsText(recipe, withoutUserIngredients)
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const metaItems: Array<{ key: string; label: string; accent?: boolean }> = [];
  if (recipe.timeMinutes !== null) {
    metaItems.push({
      key: "time",
      label: `${recipe.timeMinutes} min`,
      accent: true,
    });
  }
  if (recipe.difficulty) {
    metaItems.push({ key: "difficulty", label: recipe.difficulty });
  }
  if (recipe.servings !== null) {
    metaItems.push({
      key: "servings",
      label:
        recipe.servings === 1 ? "1 porción" : `${recipe.servings} porciones`,
    });
  }

  const nutrition = recipe.nutrition;
  const macroItems: Array<{ key: string; label: string; strong?: boolean }> = [];
  if (nutrition) {
    if (nutrition.calories !== null) {
      macroItems.push({
        key: "kcal",
        label: `${nutrition.calories} kcal`,
        strong: true,
      });
    }
    if (nutrition.carbsGrams !== null) {
      macroItems.push({
        key: "carbs",
        label: `${nutrition.carbsGrams} g carbos`,
      });
    }
    if (nutrition.proteinGrams !== null) {
      macroItems.push({
        key: "protein",
        label: `${nutrition.proteinGrams} g proteína`,
      });
    }
  }

  const hasMacros = macroItems.length > 0;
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

  const plateBalance = recipe.plateBalance ?? null;
  const platePillars: Array<{ key: string; label: string; covered: boolean }> =
    [];
  if (plateBalance) {
    if (plateBalance.veggiesAndFiber !== null) {
      platePillars.push({
        key: "veggiesAndFiber",
        label: "Verduras y fibra",
        covered: plateBalance.veggiesAndFiber,
      });
    }
    if (plateBalance.protein !== null) {
      platePillars.push({
        key: "protein",
        label: "Proteína",
        covered: plateBalance.protein,
      });
    }
    if (plateBalance.carbs !== null) {
      platePillars.push({
        key: "carbs",
        label: "Carbohidratos",
        covered: plateBalance.carbs,
      });
    }
    if (plateBalance.healthyFats !== null) {
      platePillars.push({
        key: "healthyFats",
        label: "Grasas saludables",
        covered: plateBalance.healthyFats,
      });
    }
  }
  const allPillarsCovered =
    plateBalance !== null &&
    plateBalance.veggiesAndFiber === true &&
    plateBalance.protein === true &&
    plateBalance.carbs === true &&
    plateBalance.healthyFats === true;
  const showPlateBalance =
    plateBalance !== null &&
    (platePillars.length > 0 || Boolean(plateBalance.pairingTip));

  return (
    <article className="mt-3 rounded-card border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-[var(--ink-primary)]">
      {/* Header: optional healthy badge, title & actions */}
      {recipe.healthyAlternative && (
        <div className="mb-2">
          <span className="inline-block rounded-pill border border-[var(--bubble-out-border)] bg-[var(--bubble-out)] px-3 py-0.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
            Opción más saludable
          </span>
        </div>
      )}

      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <h3 className="text-[18px] font-bold leading-snug text-[var(--ink-primary)]">
            {recipe.name}
          </h3>

          {metaItems.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[14px] tabular-nums text-[var(--ink-secondary)]">
              {metaItems.map((item, idx) => (
                <React.Fragment key={item.key}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[var(--ink-muted)]">
                      ·
                    </span>
                  )}
                  <span
                    className={
                      item.accent
                        ? "font-semibold text-[var(--accent-bot)]"
                        : "font-medium"
                    }
                  >
                    {item.label}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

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
              className={`btn-press flex size-9 items-center justify-center rounded-pill border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)] ${
                isFavorite
                  ? "border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] text-[var(--accent-warm)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-chrome)] text-[var(--ink-muted)] hover:border-[var(--accent-warm-border)] hover:text-[var(--accent-warm)]"
              }`}
            >
              <Heart
                className="size-4"
                strokeWidth={1.75}
                fill={isFavorite ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copiar receta ${recipe.name}`}
            className="btn-press flex h-9 items-center rounded-pill border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-3 text-[13px] font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent-bot)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            {copied ? "¡Copiada!" : "Copiar receta"}
          </button>
        </div>
      </div>

      {recipe.description && (
        <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
          {recipe.description}
        </p>
      )}

      {/* Flat hairline-separated Nutrition & TACC section */}
      {showNutrition && nutrition && (
        <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
          {hasMacros && (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[14px] tabular-nums">
              <span className="text-[13px] font-semibold text-[var(--ink-muted)]">
                Por porción:
              </span>
              <div className="flex flex-wrap items-center gap-x-1.5 text-[var(--ink-secondary)]">
                {macroItems.map((macro, idx) => (
                  <React.Fragment key={macro.key}>
                    {idx > 0 && (
                      <span
                        aria-hidden="true"
                        className="text-[var(--ink-muted)]"
                      >
                        ·
                      </span>
                    )}
                    <span
                      className={
                        macro.strong
                          ? "font-semibold text-[var(--ink-primary)]"
                          : "font-medium"
                      }
                    >
                      {macro.label}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {hasTacc && (
            <div
              className={`flex flex-wrap items-center gap-2 ${
                hasMacros ? "mt-2" : ""
              }`}
            >
              {taccBadgeLabel && (
                <span
                  className={`rounded-pill px-2.5 py-0.5 text-[13px] font-semibold ${
                    nutrition.glutenFree
                      ? "border border-[var(--bubble-out-border)] bg-[var(--bubble-out)] text-[var(--ink-primary)]"
                      : "border border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] text-[var(--accent-warm)]"
                  }`}
                >
                  {taccBadgeLabel}
                </span>
              )}
              {showTaccNote && (
                <span className="text-[13.5px] leading-snug text-[var(--ink-secondary)]">
                  {nutrition.taccNote}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Plate Balance section (wellness-oriented, no guilt cues) */}
      {showPlateBalance && plateBalance && (
        <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-[var(--ink-muted)]">
              Balance del plato
            </p>
            {allPillarsCovered && (
              <span className="rounded-pill border border-[var(--bubble-out-border)] bg-[var(--bubble-out)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--ink-primary)]">
                Plato completo
              </span>
            )}
          </div>

          {platePillars.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {platePillars.map((pillar) => (
                <li
                  key={pillar.key}
                  className={`inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-[13px] ${
                    pillar.covered
                      ? "border-[var(--bubble-out-border)] bg-[var(--bubble-out)] font-semibold text-[var(--ink-primary)]"
                      : "border-[var(--border-hairline)] bg-transparent font-medium text-[var(--ink-muted)]"
                  }`}
                >
                  {pillar.covered && (
                    <Check
                      className="size-3.5 shrink-0 text-[var(--accent-bot)]"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  )}
                  <span>{pillar.label}</span>
                </li>
              ))}
            </ul>
          )}

          {plateBalance.pairingTip && (
            <div className="mt-2.5 flex items-start gap-2 rounded-control bg-[var(--surface-subtle)] px-3 py-2 text-[13.5px] leading-snug text-[var(--ink-secondary)]">
              <Lightbulb
                className="mt-0.5 size-4 shrink-0 text-[var(--accent-bot)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p>{plateBalance.pairingTip}</p>
            </div>
          )}
        </div>
      )}

      {/* Ingredients: "Vas a necesitar" when requested without user ingredients, otherwise "Usás" + "Vas a necesitar" */}
      <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
        {recipe.usedIngredients.length > 0 && (
          <div>
            <p className="text-[13.5px] font-bold text-[var(--ink-primary)]">
              {withoutUserIngredients ? "Vas a necesitar" : "Usás"}
            </p>
            <ul className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              {recipe.usedIngredients.map((item, index) => (
                <li
                  key={`${cardId}-used-${index}-${item}`}
                  className="inline-flex items-center gap-1.5"
                >
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="text-[var(--ink-muted)]"
                    >
                      ·
                    </span>
                  )}
                  <span className="inline-block text-[var(--ink-primary)] first-letter:uppercase">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {recipe.missingIngredients.length > 0 ? (
          <div className={recipe.usedIngredients.length > 0 ? "mt-3" : ""}>
            <p className="text-[13.5px] font-bold text-[var(--accent-warm)]">
              Vas a necesitar
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {recipe.missingIngredients.map((item, index) => (
                <li
                  key={`${cardId}-missing-${index}-${item}`}
                  className="rounded-pill border border-[var(--accent-warm-border)] bg-[var(--accent-warm-bg)] px-3 py-0.5 text-[13.5px] font-medium text-[var(--accent-warm)] first-letter:uppercase"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          !withoutUserIngredients && (
            <div className={recipe.usedIngredients.length > 0 ? "mt-3" : ""}>
              <p className="inline-block rounded-pill bg-[var(--bubble-out)] px-3 py-0.5 text-[13.5px] font-semibold text-[var(--ink-primary)]">
                ¡Tenés todo!
              </p>
            </div>
          )
        )}
      </div>

      {/* Steps */}
      <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
        {stepsExpanded ? (
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[13.5px] font-bold text-[var(--ink-primary)]">
                Pasos
              </p>
              {defaultCollapsed && (
                <button
                  type="button"
                  onClick={() => setStepsExpanded(false)}
                  className="text-[13.5px] font-semibold text-[var(--accent-bot)] hover:underline"
                >
                  Ocultar pasos
                </button>
              )}
            </div>
            <ol className="mt-2 space-y-2 text-[15px] leading-[1.55] text-[var(--ink-primary)]">
              {recipe.steps.map((step, index) => (
                <li
                  key={`${cardId}-step-${index}-${step}`}
                  className="flex gap-2"
                >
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
            className="text-[14.5px] font-semibold text-[var(--accent-bot)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
          >
            Ver pasos ({recipe.steps.length})
          </button>
        )}
      </div>
    </article>
  );
}
