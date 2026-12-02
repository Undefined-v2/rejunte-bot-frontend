import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/api/chatApi";
import type { ChatApiClient, ChatResponse } from "@/api/types";
import { useChat } from "../useChat";

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("useChat", () => {
  it("guarda el conversationId de la respuesta y lo manda en el siguiente mensaje", async () => {
    const firstResponse: ChatResponse = {
      conversationId: "conv-123",
      message: "Primera respuesta",
      detectedIngredients: ["huevos"],
      recipes: [],
    };
    const secondResponse: ChatResponse = {
      conversationId: "conv-123",
      message: "Segunda respuesta sin horno",
      detectedIngredients: ["huevos"],
      recipes: [],
    };

    const sendMessageMock = vi
      .fn<ChatApiClient["sendMessage"]>()
      .mockResolvedValueOnce(firstResponse)
      .mockResolvedValueOnce(secondResponse);

    const apiClient: ChatApiClient = {
      sendMessage: sendMessageMock,
      resetConversation: vi.fn().mockResolvedValue(undefined),
    };

    const { result } = renderHook(() => useChat({ apiClient }));

    await act(async () => {
      await result.current.sendMessage({ text: "Tengo huevos", files: [] });
    });

    expect(result.current.conversationId).toBe("conv-123");
    expect(sendMessageMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        text: "Tengo huevos",
        conversationId: null,
      })
    );

    await act(async () => {
      await result.current.sendMessage({ text: "Algo sin horno", files: [] });
    });

    expect(sendMessageMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        text: "Algo sin horno",
        conversationId: "conv-123",
      })
    );
    expect(result.current.messages).toHaveLength(4);
  });

  it("ante un error quita el mensaje optimista y devuelve texto y adjuntos al composer", async () => {
    const onRestoreDraft = vi.fn();
    const apiClient: ChatApiClient = {
      sendMessage: vi.fn().mockRejectedValue(
        new ApiError({
          status: 502,
          detail: "La IA falló, probá de nuevo.",
          retryable: true,
        })
      ),
      resetConversation: vi.fn().mockResolvedValue(undefined),
    };

    const file = new File(["abc"], "heladera.jpg", { type: "image/jpeg" });
    const { result } = renderHook(() =>
      useChat({ apiClient, onRestoreDraft })
    );

    await act(async () => {
      await result.current.sendMessage({
        text: "Qué puedo cocinar",
        files: [file],
      });
    });

    expect(result.current.messages).toHaveLength(0);
    expect(result.current.status).toBe("error");
    expect(result.current.error?.message).toBe("La IA falló, probá de nuevo.");
    expect(onRestoreDraft).toHaveBeenCalledWith({
      text: "Qué puedo cocinar",
      files: [file],
    });
  });
});
