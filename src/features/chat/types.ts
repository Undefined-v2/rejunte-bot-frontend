import type { Recipe } from "@/features/recipes/types";

export type { Recipe };

export type ChatResponseKind = "recipes" | "question" | "guide" | "transcript";

export interface ChatResponse {
  conversationId: string;
  kind: ChatResponseKind;
  message: string;
  transcript?: string | null;
  ingredients: string[];
  uncertainIngredients: string[];
  recipes: Recipe[];
}

export interface ChatProgress {
  stage: "analyzing" | "thinking" | "ingredients" | "recipe" | (string & {});
  message: string;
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
  suggestReRecord?: boolean;
  retry: () => void;
}

export interface Conversation {
  id: string;
  conversationId: string | null;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface ChatState {
  conversations: Conversation[];
  activeConversationId: string;
  conversationId: string | null;
  messages: ChatMessage[];
  status: "idle" | "sending" | "error";
  progress: ChatProgress | null;
  error: ChatError | null;
}

export interface SendMessageInput {
  conversationId: string | null;
  text: string;
  files: File[];
  confirmTranscript?: boolean;
}

export interface ChatApiClient {
  sendMessageStream: (
    input: SendMessageInput,
    onProgress: (progress: ChatProgress) => void,
    signal: AbortSignal
  ) => Promise<ChatResponse>;
  resetConversation: (conversationId: string) => Promise<void>;
}
