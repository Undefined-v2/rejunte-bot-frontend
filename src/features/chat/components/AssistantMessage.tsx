"use client";

import React, { useId } from "react";
import { IngredientChips, RecipeCard } from "@/features/recipes";
import type { ChatResponse, Recipe } from "../types";

interface AssistantMessageProps {
  response: ChatResponse;
  time?: string;
  isFirstInGroup?: boolean;
  isLastMessage?: boolean;
  isSending?: boolean;
  onQuickReply?: (text: string) => void;
  onOpenCamera?: () => void;
  onStartRecording?: () => void;
  onFocusInput?: () => void;
  isRecipeFavorite?: (recipe: Recipe) => boolean;
  onToggleFavorite?: (recipe: Recipe, withoutUserIngredients?: boolean) => void;
}

export function AssistantMessage({
  response,
  time,
  isFirstInGroup = true,
  isLastMessage = false,
  isSending = false,
  onQuickReply,
  onOpenCamera,
  onStartRecording,
  onFocusInput,
  isRecipeFavorite,
  onToggleFavorite,
}: AssistantMessageProps) {
  const msgId = useId();
  const collapseSteps = response.recipes.length > 1;
  const showInteractiveActions = isLastMessage && !isSending;
  const withoutUserIngredients =
    response.kind === "recipes" && response.ingredients.length === 0;

  return (
    <div
      className={`animate-bubble-in flex justify-start ${
        isFirstInGroup ? "mt-3" : "mt-1.5"
      }`}
    >
      <div
        className={`relative max-w-[94%] border border-[var(--bubble-in-border)] bg-[var(--bubble-in)] px-4 py-3 text-[16px] leading-[1.5] text-[var(--ink-primary)] shadow-[0_1px_2.5px_rgba(20,25,22,0.1)] ${
          isFirstInGroup
            ? "rounded-bubble rounded-tl-bubble-tail"
            : "rounded-bubble"
        }`}
      >
        {response.message && (
          <p className="whitespace-pre-line break-words">{response.message}</p>
        )}

        {/* recipes & question show confirmed ingredients under "Tenés:" */}
        {response.kind !== "guide" && (
          <IngredientChips ingredients={response.ingredients} />
        )}

        {/* question: uncertain ingredients with quick Sí / No actions on the last message */}
        {response.kind === "question" &&
          response.uncertainIngredients.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              {response.uncertainIngredients.map((item, index) => (
                <div
                  key={`${msgId}-uncertain-${index}-${item}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2"
                >
                  <span className="text-[15px] font-semibold text-[var(--ink-primary)]">
                    ¿{item}?
                  </span>

                  {showInteractiveActions && onQuickReply && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onQuickReply(`sí, es ${item}`)}
                        className="btn-press min-h-9 rounded-control bg-[var(--accent-bot)] px-3.5 py-1.5 text-[14px] font-semibold text-white hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
                      >
                        Sí
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickReply(`no tengo ${item}`)}
                        className="btn-press min-h-9 rounded-control border border-[var(--border-hairline)] bg-[var(--surface-chrome)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-warm)] hover:text-[var(--accent-warm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
                      >
                        No
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

        {/* guide: quick actions on the last message */}
        {response.kind === "guide" && showInteractiveActions && (
          <div className="mt-3 flex flex-wrap gap-2">
            {onOpenCamera && (
              <button
                type="button"
                onClick={onOpenCamera}
                className="btn-press min-h-9 rounded-control bg-[var(--accent-bot)] px-3.5 py-1.5 text-[14px] font-semibold text-white hover:bg-[var(--accent-bot-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
              >
                Sacar foto
              </button>
            )}
            {onStartRecording && (
              <button
                type="button"
                onClick={onStartRecording}
                className="btn-press min-h-9 rounded-control border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
              >
                Grabar audio
              </button>
            )}
            {onFocusInput && (
              <button
                type="button"
                onClick={onFocusInput}
                className="btn-press min-h-9 rounded-control border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-bot)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bot)]"
              >
                Escribir ingredientes
              </button>
            )}
          </div>
        )}

        {/* recipes: RecipeCard list */}
        {response.kind === "recipes" && response.recipes.length > 0 && (
          <div className="flex flex-col">
            {response.recipes.map((recipe, index) => (
              <RecipeCard
                key={`${msgId}-recipe-${index}-${recipe.name}`}
                recipe={recipe}
                defaultCollapsed={collapseSteps}
                withoutUserIngredients={withoutUserIngredients}
                isFavorite={isRecipeFavorite ? isRecipeFavorite(recipe) : false}
                onToggleFavorite={
                  onToggleFavorite
                    ? (r) => onToggleFavorite(r, withoutUserIngredients)
                    : undefined
                }
              />
            ))}
          </div>
        )}

        {time && (
          <div className="mt-1.5 flex items-center justify-end select-none">
            <span className="text-[12px] font-medium leading-none tabular-nums text-[var(--ink-muted)]">
              {time}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
