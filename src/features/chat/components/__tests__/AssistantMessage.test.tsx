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

  it("en modo transcript muestra el texto entendido y permite confirmar, corregir o grabar de nuevo", async () => {
    const user = userEvent.setup();
    const onConfirmTranscript = vi.fn();
    const onStartRecording = vi.fn();

    const response: ChatResponse = {
      conversationId: "conv-3",
      kind: "transcript",
      message: "Entendí esto: «Tengo arroz y huevos» ¿Es así?",
      transcript: "Tengo arroz y huevos",
      ingredients: [],
      uncertainIngredients: [],
      recipes: [],
    };

    const { rerender } = render(
      <AssistantMessage
        response={response}
        isLastMessage
        onConfirmTranscript={onConfirmTranscript}
        onStartRecording={onStartRecording}
      />
    );

    expect(screen.getByText("“Tengo arroz y huevos”")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sí, es eso" }));
    expect(onConfirmTranscript).toHaveBeenCalledWith();

    await user.click(screen.getByRole("button", { name: "Grabar de nuevo" }));
    expect(onStartRecording).toHaveBeenCalledTimes(1);

    // Corregir con textarea precargado
    await user.click(screen.getByRole("button", { name: "Corregir" }));
    const editBox = screen.getByLabelText(/Corregí la transcripción/i);
    expect(editBox).toHaveValue("Tengo arroz y huevos");
    await user.clear(editBox);
    await user.type(editBox, "Tengo arroz, pollo y huevos");
    await user.click(
      screen.getByRole("button", { name: "Enviar corrección" })
    );
    expect(onConfirmTranscript).toHaveBeenCalledWith(
      "Tengo arroz, pollo y huevos"
    );

    // Cuando deja de ser el último mensaje, oculta las acciones
    rerender(
      <AssistantMessage
        response={response}
        isLastMessage={false}
        onConfirmTranscript={onConfirmTranscript}
        onStartRecording={onStartRecording}
      />
    );
    expect(
      screen.queryByRole("button", { name: "Sí, es eso" })
    ).not.toBeInTheDocument();
  });
});
