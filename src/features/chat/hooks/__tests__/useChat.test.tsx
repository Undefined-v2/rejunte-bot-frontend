import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/chatApi";
import type { ChatApiClient, ChatProgress, ChatResponse } from "../../types";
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

    const sendStreamMock = vi
      .fn<ChatApiClient["sendMessageStream"]>()
      .mockResolvedValueOnce(firstResponse)
      .mockResolvedValueOnce(secondResponse);

    const apiClient: ChatApiClient = {
      sendMessageStream: sendStreamMock,
      resetConversation: vi.fn().mockResolvedValue(undefined),
    };

    const { result } = renderHook(() => useChat({ apiClient }));

    await act(async () => {
      await result.current.sendMessage({ text: "Tengo huevos", files: [] });
    });

    expect(result.current.conversationId).toBe("conv-123");
    expect(sendStreamMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        text: "Tengo huevos",
        conversationId: null,
      }),
      expect.any(Function),
      expect.any(AbortSignal)
    );

    await act(async () => {
      await result.current.sendMessage({ text: "Algo sin horno", files: [] });
    });

    expect(sendStreamMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        text: "Algo sin horno",
        conversationId: "conv-123",
      }),
      expect.any(Function),
      expect.any(AbortSignal)
    );
    expect(result.current.messages).toHaveLength(4);
  });

  it("muestra el último progreso durante el envío y lo limpia al terminar", async () => {
    let emitProgress: ((p: ChatProgress) => void) | null = null;
    let resolveRequest: ((res: ChatResponse) => void) | null = null;

    const apiClient: ChatApiClient = {
      sendMessageStream: vi.fn((_input, onProgress) => {
        emitProgress = onProgress;
        return new Promise<ChatResponse>((resolve) => {
          resolveRequest = resolve;
        });
      }),
      resetConversation: vi.fn().mockResolvedValue(undefined),
    };

    const { result } = renderHook(() => useChat({ apiClient }));

    let sendPromise: Promise<boolean>;
    act(() => {
      sendPromise = result.current.sendMessage({
        text: "Tengo tomate y huevos",
        files: [],
      });
    });

    expect(result.current.status).toBe("sending");
    expect(result.current.progress).toBeNull();

    act(() => {
      emitProgress?.({ stage: "analyzing", message: "Mirando tu foto…" });
    });
    expect(result.current.progress).toEqual({
      stage: "analyzing",
      message: "Mirando tu foto…",
    });

    act(() => {
      emitProgress?.({ stage: "recipe", message: "Escribiendo la receta 1…" });
    });
    expect(result.current.progress).toEqual({
      stage: "recipe",
      message: "Escribiendo la receta 1…",
    });

    await act(async () => {
      resolveRequest?.({
        conversationId: "conv-stream",
        message: "Listo",
        detectedIngredients: ["tomate", "huevos"],
        recipes: [],
      });
      await sendPromise!;
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.progress).toBeNull();
  });

  it("ante un error quita el mensaje optimista y devuelve texto y adjuntos al composer", async () => {
    const onRestoreDraft = vi.fn();
    const apiClient: ChatApiClient = {
      sendMessageStream: vi.fn().mockRejectedValue(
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
    expect(result.current.progress).toBeNull();
    expect(result.current.error?.message).toBe("La IA falló, probá de nuevo.");
    expect(onRestoreDraft).toHaveBeenCalledWith({
      text: "Qué puedo cocinar",
      files: [file],
    });
  });

  it("permite crear múltiples sesiones, guardar recetas con título automático, cambiar y borrar", async () => {
    const resetConversationMock = vi.fn().mockResolvedValue(undefined);
    const sendStreamMock = vi
      .fn<ChatApiClient["sendMessageStream"]>()
      .mockResolvedValueOnce({
        conversationId: "conv-a",
        message: "Receta lista",
        detectedIngredients: ["huevos", "papas"],
        recipes: [
          {
            name: "Tortilla de papas",
            description: null,
            timeMinutes: 20,
            difficulty: "fácil",
            servings: 2,
            usedIngredients: ["huevos", "papas"],
            missingIngredients: [],
            steps: ["Cocinar todo"],
          },
        ],
      })
      .mockResolvedValueOnce({
        conversationId: "conv-b",
        message: "Otra receta",
        detectedIngredients: ["arroz"],
        recipes: [],
      });

    const apiClient: ChatApiClient = {
      sendMessageStream: sendStreamMock,
      resetConversation: resetConversationMock,
    };

    const { result } = renderHook(() => useChat({ apiClient }));

    await act(async () => {
      await result.current.sendMessage({
        text: "Tengo huevos y papas",
        files: [],
      });
    });

    const firstSessionId = result.current.activeSessionId;
    expect(result.current.activeSession.title).toBe("Tortilla de papas");

    act(() => {
      result.current.createSession();
    });

    const secondSessionId = result.current.activeSessionId;
    expect(secondSessionId).not.toBe(firstSessionId);
    expect(result.current.sessions).toHaveLength(2);
    expect(result.current.messages).toHaveLength(0);

    await act(async () => {
      await result.current.sendMessage({ text: "Tengo arroz", files: [] });
    });

    expect(result.current.conversationId).toBe("conv-b");

    act(() => {
      result.current.selectSession(firstSessionId);
    });
    expect(result.current.conversationId).toBe("conv-a");
    expect(result.current.activeSession.title).toBe("Tortilla de papas");

    await act(async () => {
      await result.current.deleteSession(firstSessionId);
    });
    expect(resetConversationMock).toHaveBeenCalledWith("conv-a");
    expect(result.current.sessions).toHaveLength(1);
    expect(result.current.activeSessionId).toBe(secondSessionId);
  });

  it("sigue resolviendo la petición en segundo plano al cambiar de chat y guarda la respuesta en el chat original", async () => {
    let resolveFirst: ((res: ChatResponse) => void) | null = null;
    const captured: { signal: AbortSignal | null } = { signal: null };

    const apiClient: ChatApiClient = {
      sendMessageStream: vi.fn((_input, _onProgress, signal) => {
        captured.signal = signal;
        return new Promise<ChatResponse>((resolve) => {
          resolveFirst = resolve;
        });
      }),
      resetConversation: vi.fn().mockResolvedValue(undefined),
    };

    const { result } = renderHook(() => useChat({ apiClient }));
    const chatAId = result.current.activeSessionId;

    // Enviar mensaje en Chat A (queda pendiente)
    let sendAPromise: Promise<boolean>;
    act(() => {
      sendAPromise = result.current.sendMessage({
        text: "Tengo fideos y tomate",
        files: [],
      });
    });

    expect(result.current.status).toBe("sending");

    // Crear y cambiar a Chat B mientras Chat A sigue en curso
    act(() => {
      result.current.createSession();
    });

    const chatBId = result.current.activeSessionId;
    expect(chatBId).not.toBe(chatAId);
    expect(result.current.status).toBe("idle");
    expect(captured.signal?.aborted).toBe(false);
    expect(result.current.runtimeBySession[chatAId]?.status).toBe("sending");

    // Chat A termina de responder en segundo plano
    await act(async () => {
      resolveFirst?.({
        conversationId: "conv-bg",
        message: "Fideos con salsa rápida listos",
        detectedIngredients: ["fideos", "tomate"],
        recipes: [],
      });
      await sendAPromise!;
    });

    // Seguimos en Chat B sin interrupciones
    expect(result.current.activeSessionId).toBe(chatBId);
    expect(result.current.messages).toHaveLength(0);

    // Volvemos a Chat A y la respuesta de la IA ya está guardada ahí
    act(() => {
      result.current.selectSession(chatAId);
    });
    expect(result.current.conversationId).toBe("conv-bg");
    expect(result.current.status).toBe("idle");
    expect(result.current.messages).toHaveLength(2);
    expect(
      result.current.messages[1].role === "assistant" &&
        result.current.messages[1].response.message
    ).toBe("Fideos con salsa rápida listos");
  });
});
