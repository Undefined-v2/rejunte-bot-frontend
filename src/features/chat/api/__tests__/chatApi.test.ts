import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  buildMessageFormData,
  NETWORK_ERROR_MESSAGE,
  sendMessageStream,
} from "../chatApi";
import type { ChatProgress, ChatResponse } from "../../types";

const enc = new TextEncoder();

function createSseResponse(chunks: string[]): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(enc.encode(chunk));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream; charset=utf-8" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("chatApi", () => {
  it("arma FormData con un campo files por archivo y conversationId solo si existe", () => {
    const f1 = new File(["a"], "foto1.jpg", { type: "image/jpeg" });
    const f2 = new File(["b"], "audio.wav", { type: "audio/wav" });

    const fdWithoutConv = buildMessageFormData({
      text: "tengo arroz",
      files: [f1, f2],
    });
    expect(fdWithoutConv.get("text")).toBe("tengo arroz");
    expect(fdWithoutConv.getAll("files")).toHaveLength(2);
    expect(fdWithoutConv.has("conversationId")).toBe(false);

    const fdWithConv = buildMessageFormData({
      text: "algo sin horno",
      conversationId: "5b0f6b0e-1234-4567-89ab-cdef01234567",
    });
    expect(fdWithConv.get("conversationId")).toBe(
      "5b0f6b0e-1234-4567-89ab-cdef01234567"
    );
    expect(fdWithConv.getAll("files")).toHaveLength(0);
    expect(fdWithConv.has("confirmTranscript")).toBe(false);

    const fdConfirm = buildMessageFormData({
      conversationId: "5b0f6b0e-1234-4567-89ab-cdef01234567",
      text: "tengo arroz y pollo",
      files: [f1],
      confirmTranscript: true,
    });
    expect(fdConfirm.get("confirmTranscript")).toBe("true");
    expect(fdConfirm.get("text")).toBe("tengo arroz y pollo");
    expect(fdConfirm.getAll("files")).toHaveLength(0);
  });

  it("llama a onProgress por cada evento progress y resuelve con el result", async () => {
    const payload: ChatResponse = {
      conversationId: "uuid-1",
      kind: "recipes",
      message: "Acá tenés una receta",
      ingredients: ["arroz", "atún"],
      uncertainIngredients: [],
      recipes: [],
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      createSseResponse([
        'event:progress\ndata:{"stage":"analyzing","message":"Leyendo tus ingredientes…"}\n\n',
        ": ping\n\n",
        'event:progress\ndata:{"stage":"ingredients","message":"Ya tengo los ingredientes."}\n\n',
        `event:result\ndata:${JSON.stringify(payload)}\n\n`,
      ])
    );

    const seenProgress: ChatProgress[] = [];
    const controller = new AbortController();

    const result = await sendMessageStream(
      { conversationId: null, text: "tengo arroz y atún", files: [] },
      (p) => seenProgress.push(p),
      controller.signal
    );

    expect(result).toEqual(payload);
    expect(seenProgress).toEqual([
      { stage: "analyzing", message: "Leyendo tus ingredientes…" },
      { stage: "ingredients", message: "Ya tengo los ingredientes." },
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/chat/messages/stream");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBeInstanceOf(FormData);
    expect(init?.headers).toEqual({
      Accept: "text/event-stream, application/problem+json",
    });
  });

  it("rechaza con ApiError ante un 4xx con ProblemDetail", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          title: "Unsupported Media Type",
          status: 415,
          detail: "El archivo foto.heic tiene un formato no soportado.",
        }),
        {
          status: 415,
          headers: { "Content-Type": "application/problem+json" },
        }
      )
    );

    await expect(
      sendMessageStream(
        { conversationId: null, text: "hola", files: [] },
        vi.fn(),
        new AbortController().signal
      )
    ).rejects.toSatisfy((err: unknown) => {
      return (
        err instanceof ApiError &&
        err.status === 415 &&
        err.detail === "El archivo foto.heic tiene un formato no soportado."
      );
    });
  });

  it("rechaza con ApiError ante un evento SSE error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      createSseResponse([
        'event:progress\ndata:{"stage":"analyzing","message":"Mirando tu foto…"}\n\n',
        'event:error\ndata:{"title":"Bad Gateway","status":502,"detail":"La IA no respondió a tiempo."}\n\n',
      ])
    );

    await expect(
      sendMessageStream(
        { conversationId: null, text: "hola", files: [] },
        vi.fn(),
        new AbortController().signal
      )
    ).rejects.toSatisfy((err: unknown) => {
      return (
        err instanceof ApiError &&
        err.status === 502 &&
        err.detail === "La IA no respondió a tiempo." &&
        err.retryable === true
      );
    });
  });

  it("rechaza con ApiError de red si el stream termina sin result ni error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      createSseResponse([
        'event:progress\ndata:{"stage":"analyzing","message":"Analizando…"}\n\n',
      ])
    );

    await expect(
      sendMessageStream(
        { conversationId: null, text: "hola", files: [] },
        vi.fn(),
        new AbortController().signal
      )
    ).rejects.toSatisfy((err: unknown) => {
      return (
        err instanceof ApiError &&
        err.detail === NETWORK_ERROR_MESSAGE &&
        err.retryable === true
      );
    });
  });
});
