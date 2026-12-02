import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, buildMessageFormData, sendMessage } from "../chatApi";
import type { ChatResponse } from "../types";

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
  });

  it("convierte un ProblemDetail del backend en ApiError con detail", async () => {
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
      sendMessage({ text: "hola" })
    ).rejects.toSatisfy((err: unknown) => {
      return (
        err instanceof ApiError &&
        err.status === 415 &&
        err.detail === "El archivo foto.heic tiene un formato no soportado."
      );
    });
  });

  it("devuelve ChatResponse cuando la API responde 200", async () => {
    const payload: ChatResponse = {
      conversationId: "uuid-1",
      message: "Acá tenés una receta",
      detectedIngredients: ["arroz", "atún"],
      recipes: [],
    };

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const result = await sendMessage({ text: "tengo arroz y atún" });
    expect(result).toEqual(payload);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe("POST");
    expect(init?.body).toBeInstanceOf(FormData);
    // Must not set Content-Type manually
    expect(init?.headers).toBeUndefined();
  });
});
