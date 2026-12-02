import type {
  ChatApiClient,
  ChatResponse,
  ProblemDetail,
  SendMessageParams,
} from "./types";

export const REQUEST_TIMEOUT_MS = 150_000;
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

export function buildMessageFormData({
  text,
  files,
  conversationId,
}: Pick<SendMessageParams, "text" | "files" | "conversationId">): FormData {
  const formData = new FormData();
  const trimmed = text?.trim();
  if (trimmed) {
    formData.append("text", trimmed);
  }
  if (files && files.length > 0) {
    for (const file of files) {
      formData.append("files", file);
    }
  }
  if (conversationId) {
    formData.append("conversationId", conversationId);
  }
  return formData;
}

export async function sendMessage({
  text,
  files,
  conversationId,
  signal,
}: SendMessageParams): Promise<ChatResponse> {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException("Pedido cancelado", "AbortError");
    }
    signal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const formData = buildMessageFormData({ text, files, conversationId });
  const url = `${getApiBaseUrl()}/api/chat/messages`;

  try {
    const response = await fetch(url, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      let parsed: unknown = null;
      try {
        parsed = await response.json();
      } catch {
        // Non-JSON response (e.g. proxy 502) -> generic network error
        throw new ApiError({
          status: response.status,
          title: "Error de conexión",
          detail: NETWORK_ERROR_MESSAGE,
          retryable: true,
        });
      }

      if (isProblemDetail(parsed)) {
        throw new ApiError({
          status: parsed.status ?? response.status,
          title: parsed.title ?? "Error",
          detail: parsed.detail,
          retryable: response.status === 502 || response.status >= 500,
        });
      }

      throw new ApiError({
        status: response.status,
        title: "Error",
        detail: NETWORK_ERROR_MESSAGE,
        retryable: true,
      });
    }

    return (await response.json()) as ChatResponse;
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
    signal?.removeEventListener("abort", onExternalAbort);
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
  sendMessage,
  resetConversation,
};
