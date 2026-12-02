import type { ChatMessage } from "@/api/types";

const STORAGE_KEY = "rejunte_chat_state_v1";

export interface StoredChatData {
  conversationId: string | null;
  messages: ChatMessage[];
}

function stripObjectUrls(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((msg) => {
    if (msg.role !== "user") return msg;
    return {
      ...msg,
      attachments: msg.attachments.map(({ name, kind }) => ({ name, kind })),
    };
  });
}

export function loadChatStorage(): StoredChatData {
  if (typeof window === "undefined") {
    return { conversationId: null, messages: [] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { conversationId: null, messages: [] };
    const parsed = JSON.parse(raw) as Partial<StoredChatData>;
    return {
      conversationId:
        typeof parsed.conversationId === "string"
          ? parsed.conversationId
          : null,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch {
    return { conversationId: null, messages: [] };
  }
}

export function saveChatStorage(data: StoredChatData): void {
  if (typeof window === "undefined") return;
  try {
    const sanitized: StoredChatData = {
      conversationId: data.conversationId,
      messages: stripObjectUrls(data.messages),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearChatStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
