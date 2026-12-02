import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ChatResponse } from "../../types";
import { AssistantMessage } from "../AssistantMessage";

describe("AssistantMessage", () => {
  it("en modo guide muestra el mensaje y las acciones rápidas en el último mensaje", async () => {
    const user = userEvent.setup();
    const onOpenCamera = vi.fn();
    const onStartRecording = vi.fn();
    const onFocusInput = vi.fn();

    const response: ChatResponse = {
      conversationId: "conv-1",
      kind: "guide",
      message: "Contame qué ingredientes tenés así te sugiero recetas.",
      ingredients: [],
      uncertainIngredients: [],
      recipes: [],
    };

    render(
      <AssistantMessage
        response={response}
        isLastMessage
        onOpenCamera={onOpenCamera}
        onStartRecording={onStartRecording}
        onFocusInput={onFocusInput}
      />
    );

    expect(
      screen.getByText("Contame qué ingredientes tenés así te sugiero recetas.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Tenés:")).not.toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sacar foto" }));
    await user.click(screen.getByRole("button", { name: "Grabar audio" }));
    await user.click(
      screen.getByRole("button", { name: "Escribir ingredientes" })
    );

    expect(onOpenCamera).toHaveBeenCalledTimes(1);
    expect(onStartRecording).toHaveBeenCalledTimes(1);
    expect(onFocusInput).toHaveBeenCalledTimes(1);
  });

  it("en modo question muestra ingredientes dudosos con Sí/No solo en el último mensaje", async () => {
    const user = userEvent.setup();
    const onQuickReply = vi.fn();

    const response: ChatResponse = {
      conversationId: "conv-2",
      kind: "question",
      message: "¿Eso blanco es queso?",
      ingredients: ["huevos"],
      uncertainIngredients: ["queso"],
      recipes: [],
    };

    const { rerender } = render(
      <AssistantMessage
        response={response}
        isLastMessage
        onQuickReply={onQuickReply}
      />
    );

    expect(screen.getByText("Tenés:")).toBeInTheDocument();
    expect(screen.getByText("¿queso?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sí" }));
    expect(onQuickReply).toHaveBeenCalledWith("sí, es queso");

    await user.click(screen.getByRole("button", { name: "No" }));
    expect(onQuickReply).toHaveBeenCalledWith("no tengo queso");

    // Cuando ya no es el último mensaje, se ocultan los botones Sí / No
    rerender(
      <AssistantMessage
        response={response}
        isLastMessage={false}
        onQuickReply={onQuickReply}
      />
    );
    expect(screen.queryByRole("button", { name: "Sí" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "No" })).not.toBeInTheDocument();
  });
});
