import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ChatResponse } from "@/api/types";
import { AssistantMessage } from "../AssistantMessage";

describe("AssistantMessage", () => {
  it("con recipes vacío muestra solo el mensaje", () => {
    const response: ChatResponse = {
      conversationId: "conv-1",
      message: "Contame qué ingredientes tenés así te sugiero recetas.",
      detectedIngredients: [],
      recipes: [],
    };

    render(<AssistantMessage response={response} />);

    expect(
      screen.getByText("Contame qué ingredientes tenés así te sugiero recetas.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Detecté:")).not.toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});
