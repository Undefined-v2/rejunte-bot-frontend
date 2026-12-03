import { parseSseStream } from "./sse";
import type {
  ChatApiClient,
  ChatProgress,
  ChatResponse,
  ProblemDetail,
  SendMessageInput,
} from "../types";

export const REQUEST_TIMEOUT_MS = 180_000;
export const NETWORK_ERROR_MESSAGE =
  "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.";

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly title: string;
  readonly retryable: boolean;

  constructor({
    status,
    detail,
    title = "Error",
    retryable = false,
  }: {
    status: number;
    detail: string;
    title?: string;
    retryable?: boolean;
  }) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.title = title;
    this.retryable = retryable;
  }
}

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
}

function isProblemDetail(value: unknown): value is ProblemDetail {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as ProblemDetail).detail === "string" &&
    (value as ProblemDetail).detail.trim().length > 0
  );
}

function toProblemApiError(
  parsed: unknown,
  fallbackStatus: number
): ApiError {
  if (isProblemDetail(parsed)) {
    const status = parsed.status ?? fallbackStatus;
    return new ApiError({
      status,
      title: parsed.title ?? "Error",
      detail: parsed.detail,
      retryable: status === 502 || status >= 500,
    });
  }

  return new ApiError({
    status: fallbackStatus,
    title: "Error",
    detail: NETWORK_ERROR_MESSAGE,
    retryable: true,
  });
}

export function buildMessageFormData({
  text,
  files,
  conversationId,
  confirmTranscript,
}: {
  text?: string;
  files?: File[];
  conversationId?: string | null;
  confirmTranscript?: boolean;
}): FormData {
  const formData = new FormData();
  const trimmed = text?.trim();
  if (trimmed) {
    formData.append("text", trimmed);
  }
  if (!confirmTranscript && files && files.length > 0) {
    for (const file of files) {
      formData.append("files", file);
    }
  }
  if (conversationId) {
    formData.append("conversationId", conversationId);
  }
  if (confirmTranscript) {
    formData.append("confirmTranscript", "true");
  }
  return formData;
}

export async function sendMessageStream(
  input: SendMessageInput,
  onProgress: (progress: ChatProgress) => void,
  signal: AbortSignal
): Promise<ChatResponse> {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (signal.aborted) {
    clearTimeout(timeoutId);
    throw new DOMException("Pedido cancelado", "AbortError");
  }
  signal.addEventListener("abort", onExternalAbort, { once: true });

  const formData = buildMessageFormData(input);
  const url = `${getApiBaseUrl()}/api/chat/messages/stream`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "text/event-stream, application/problem+json",
      },
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      let parsed: unknown = null;
      try {
        parsed = await response.json();
      } catch {
        throw new ApiError({
          status: response.status,
          title: "Error de conexión",
          detail: NETWORK_ERROR_MESSAGE,
          retryable: true,
        });
      }
      throw toProblemApiError(parsed, response.status);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      return (await response.json()) as ChatResponse;
    }

    if (!response.body) {
      throw new ApiError({
        status: 0,
        title: "Error de red",
        detail: NETWORK_ERROR_MESSAGE,
        retryable: true,
      });
    }

    for await (const sseEvent of parseSseStream(response.body)) {
      if (sseEvent.event === "progress") {
        try {
          const parsed = JSON.parse(sseEvent.data) as ChatProgress;
          if (parsed && typeof parsed.message === "string") {
            onProgress(parsed);
          }
        } catch {
          // Ignore malformed progress event
        }
      } else if (sseEvent.event === "result") {
        return JSON.parse(sseEvent.data) as ChatResponse;
      } else if (sseEvent.event === "error") {
        let parsed: unknown = null;
        try {
          parsed = JSON.parse(sseEvent.data);
        } catch {
          // fall through to generic error
        }
        throw toProblemApiError(parsed, 502);
      }
    }

    // Stream closed cleanly without result or error -> treat as network error
    throw new ApiError({
      status: 0,
      title: "Conexión interrumpida",
      detail: NETWORK_ERROR_MESSAGE,
      retryable: true,
    });
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }

    if (err instanceof DOMException && err.name === "AbortError") {
      if (timedOut) {
        throw new ApiError({
          status: 0,
          title: "Tiempo agotado",
          detail: NETWORK_ERROR_MESSAGE,
          retryable: true,
        });
      }
      throw err;
    }

    throw new ApiError({
      status: 0,
      title: "Error de red",
      detail: NETWORK_ERROR_MESSAGE,
      retryable: true,
    });
  } finally {
    clearTimeout(timeoutId);
    signal.removeEventListener("abort", onExternalAbort);
  }
}

export async function resetConversation(conversationId: string): Promise<void> {
  if (!conversationId) return;
  const url = `${getApiBaseUrl()}/api/chat/conversations/${encodeURIComponent(
    conversationId
  )}`;
  try {
    await fetch(url, { method: "DELETE" });
  } catch {
    // Per spec: ignore DELETE failures and clear local state anyway
  }
}

export const chatApi: ChatApiClient = {
  sendMessageStream,
  resetConversation,
};
