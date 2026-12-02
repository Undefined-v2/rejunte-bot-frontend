import React from "react";
import type { ChatResponse } from "@/api/types";
import { IngredientChips } from "./IngredientChips";
import { RecipeCard } from "./RecipeCard";

interface AssistantMessageProps {
  response: ChatResponse;
  time?: string;
  isFirstInGroup?: boolean;
}

export function AssistantMessage({
  response,
  time,
  isFirstInGroup = true,
}: AssistantMessageProps) {
  const collapseSteps = response.recipes.length > 1;

  return (
    <div
      className={`animate-bubble-in flex justify-start ${
        isFirstInGroup ? "mt-3" : "mt-1.5"
      }`}
    >
      <div
        className={`relative max-w-[92%] border border-[var(--bubble-in-border)] bg-[var(--bubble-in)] px-3.5 py-2.5 text-[14.5px] leading-[1.45] text-[var(--ink-primary)] shadow-[0_1px_2.5px_rgba(20,25,22,0.1)] ${
          isFirstInGroup ? "rounded-2xl rounded-tl-[5px]" : "rounded-2xl"
        }`}
      >
        {response.message && (
          <p className="whitespace-pre-line break-words">{response.message}</p>
        )}

        <IngredientChips ingredients={response.detectedIngredients} />

        {response.recipes.length > 0 && (
          <div className="flex flex-col">
            {response.recipes.map((recipe, index) => (
              <RecipeCard
                key={`${recipe.name}-${index}`}
                recipe={recipe}
                defaultCollapsed={collapseSteps}
              />
            ))}
          </div>
        )}

        {time && (
          <div className="mt-1.5 flex items-center justify-end select-none">
            <span className="text-[11px] font-medium leading-none tabular-nums text-[var(--ink-muted)]">
              {time}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
