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
      kind: "recipes",
      message: "Primera respuesta",
      ingredients: ["huevos"],
      uncertainIngredients: [],
      recipes: [],
    };
    const secondResponse: ChatResponse = {
      conversationId: "conv-123",
      kind: "recipes",
      message: "Segunda respuesta sin horno",
      ingredients: ["huevos"],
      uncertainIngredients: [],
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

  it("muestra el último progreso (incluso con etapas repetidas) y lo limpia al terminar", async () => {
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
      emitProgress?.({ stage: "recipe", message: "Escribiendo la receta 1…" });
    });
    expect(result.current.progress?.message).toBe("Escribiendo la receta 1…");

    // Etapas repetidas en segunda pasada del modelo
    act(() => {
      emitProgress?.({ stage: "analyzing", message: "Revisando tu pedido…" });
    });
    expect(result.current.progress?.message).toBe("Revisando tu pedido…");

    await act(async () => {
      resolveRequest?.({
        conversationId: "conv-stream",
        kind: "recipes",
        message: "Listo",
        ingredients: ["tomate", "huevos"],
        uncertainIngredients: [],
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

  it("permite crear múltiples conversaciones, cambiar y borrar", async () => {
    const resetConversationMock = vi.fn().mockResolvedValue(undefined);
    const sendStreamMock = vi
      .fn<ChatApiClient["sendMessageStream"]>()
      .mockResolvedValueOnce({
        conversationId: "conv-a",
        kind: "recipes",
        message: "Receta lista",
        ingredients: ["huevos", "papas"],
        uncertainIngredients: [],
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
            healthyAlternative: false,
            nutrition: null,
          },
        ],
      })
      .mockResolvedValueOnce({
        conversationId: "conv-b",
        kind: "guide",
        message: "Contame más",
        ingredients: [],
        uncertainIngredients: [],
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

    const firstId = result.current.activeConversationId;
    expect(result.current.activeConversation.title).toBe("Tortilla de papas");

    act(() => {
      result.current.createConversation();
    });

    const secondId = result.current.activeConversationId;
    expect(secondId).not.toBe(firstId);
    expect(result.current.conversations).toHaveLength(2);
    expect(result.current.messages).toHaveLength(0);

    await act(async () => {
      await result.current.sendMessage({ text: "Hola", files: [] });
    });

    expect(result.current.conversationId).toBe("conv-b");

    act(() => {
      result.current.selectConversation(firstId);
    });
    expect(result.current.conversationId).toBe("conv-a");
    expect(result.current.activeConversation.title).toBe("Tortilla de papas");

    await act(async () => {
      await result.current.deleteConversation(firstId);
    });
    expect(resetConversationMock).toHaveBeenCalledWith("conv-a");
    expect(result.current.conversations).toHaveLength(1);
    expect(result.current.activeConversationId).toBe(secondId);
  });

  it("sigue resolviendo la petición en segundo plano al cambiar de chat", async () => {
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
    const chatAId = result.current.activeConversationId;

    let sendAPromise: Promise<boolean>;
    act(() => {
      sendAPromise = result.current.sendMessage({
        text: "Tengo fideos y tomate",
        files: [],
      });
    });

    expect(result.current.status).toBe("sending");

    act(() => {
      result.current.createConversation();
    });

    const chatBId = result.current.activeConversationId;
    expect(chatBId).not.toBe(chatAId);
    expect(result.current.status).toBe("idle");
    expect(captured.signal?.aborted).toBe(false);
    expect(result.current.runtimeByConversation[chatAId]?.status).toBe(
      "sending"
    );

    await act(async () => {
      resolveFirst?.({
        conversationId: "conv-bg",
        kind: "recipes",
        message: "Fideos con salsa rápida listos",
        ingredients: ["fideos", "tomate"],
        uncertainIngredients: [],
        recipes: [],
      });
      await sendAPromise!;
    });

    expect(result.current.activeConversationId).toBe(chatBId);
    expect(result.current.messages).toHaveLength(0);

    act(() => {
      result.current.selectConversation(chatAId);
    });
    expect(result.current.conversationId).toBe("conv-bg");
    expect(result.current.status).toBe("idle");
    expect(result.current.messages).toHaveLength(2);
    expect(
      result.current.messages[1].role === "assistant" &&
        result.current.messages[1].response.message
    ).toBe("Fideos con salsa rápida listos");
  });

  it("permite confirmar una transcripción sin texto ni archivos y sugiere grabar de nuevo ante 400", async () => {
    const sendStreamMock = vi
      .fn<ChatApiClient["sendMessageStream"]>()
      .mockResolvedValueOnce({
        conversationId: "conv-audio",
        kind: "recipes",
        message: "Recetas listas",
        transcript: null,
        ingredients: ["arroz", "huevos"],
        uncertainIngredients: [],
        recipes: [],
      })
      .mockRejectedValueOnce(
        new ApiError({
          status: 400,
          detail: "No hay una transcripción pendiente para confirmar.",
          retryable: false,
        })
      );

    const apiClient: ChatApiClient = {
      sendMessageStream: sendStreamMock,
      resetConversation: vi.fn().mockResolvedValue(undefined),
    };

    const { result } = renderHook(() => useChat({ apiClient }));

    await act(async () => {
      await result.current.sendMessage({
        text: "",
        files: [],
        confirmTranscript: true,
      });
    });

    expect(sendStreamMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        text: "",
        files: [],
        confirmTranscript: true,
      }),
      expect.any(Function),
      expect.any(AbortSignal)
    );
    expect(result.current.messages[0].role).toBe("user");
    if (result.current.messages[0].role === "user") {
      expect(result.current.messages[0].text).toBe("Sí, es eso");
    }

    await act(async () => {
      await result.current.sendMessage({
        text: "",
        files: [],
        confirmTranscript: true,
      });
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error?.message).toBe(
      "No hay una transcripción pendiente para confirmar."
    );
    expect(result.current.error?.suggestReRecord).toBe(true);
  });
});
