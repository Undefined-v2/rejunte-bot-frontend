export interface ChatResponse {
  conversationId: string;
  message: string;
  detectedIngredients: string[];
  recipes: Recipe[];
}

export interface Recipe {
  name: string;
  description: string | null;
  timeMinutes: number | null;
  difficulty: string | null;
  servings: number | null;
  usedIngredients: string[];
  missingIngredients: string[];
  steps: string[];
}

export interface ProblemDetail {
  title: string;
  status: number;
  detail: string;
}

export type AttachmentKind = "image" | "video" | "audio";

export interface AttachmentPreview {
  name: string;
  kind: AttachmentKind;
  url?: string;
}

export type ChatMessage =
  | {
      id: string;
      role: "user";
      text: string;
      attachments: AttachmentPreview[];
      time?: string;
    }
  | {
      id: string;
      role: "assistant";
      response: ChatResponse;
      time?: string;
    };

export interface ChatError {
  message: string;
  retryable: boolean;
  retry: () => void;
}

export interface ChatState {
  conversationId: string | null;
  messages: ChatMessage[];
  status: "idle" | "sending" | "error";
  error: ChatError | null;
}

export interface SendMessageParams {
  text?: string;
  files?: File[];
  conversationId?: string | null;
  signal?: AbortSignal;
}

export interface ChatApiClient {
  sendMessage: (params: SendMessageParams) => Promise<ChatResponse>;
  resetConversation: (conversationId: string) => Promise<void>;
}
