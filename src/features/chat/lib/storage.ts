import type { ChatMessage, ChatSession } from "../types";

const SESSIONS_STORAGE_KEY = "rejunte_chat_sessions_v2";
const LEGACY_STORAGE_KEY = "rejunte_chat_state_v1";

export interface StoredSessionsData {
  sessions: ChatSession[];
  activeSessionId: string | null;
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

function sanitizeSessions(sessions: ChatSession[]): ChatSession[] {
  return sessions.map((session) => ({
    ...session,
    messages: stripObjectUrls(session.messages),
  }));
}

function deriveTitleFromMessages(messages: ChatMessage[]): string {
  for (const msg of messages) {
    if (msg.role === "assistant" && msg.response.recipes.length > 0) {
      return msg.response.recipes[0].name;
    }
  }
  for (const msg of messages) {
    if (msg.role === "user") {
      if (msg.text.trim()) {
        return msg.text.trim().slice(0, 48);
      }
      if (msg.attachments.length > 0) {
        const firstKind = msg.attachments[0].kind;
        if (firstKind === "image") return "Foto de ingredientes";
        if (firstKind === "video") return "Video de cocina";
        return "Audio de ingredientes";
      }
    }
  }
  return "Nuevo chat";
}

export function loadSessionsStorage(): StoredSessionsData {
  if (typeof window === "undefined") {
    return { sessions: [], activeSessionId: null };
  }

  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredSessionsData>;
      const validSessions = Array.isArray(parsed.sessions)
        ? parsed.sessions.filter(
            (s): s is ChatSession =>
              typeof s === "object" &&
              s !== null &&
              typeof s.id === "string" &&
              Array.isArray(s.messages)
          )
        : [];
      return {
        sessions: validSessions,
        activeSessionId:
          typeof parsed.activeSessionId === "string"
            ? parsed.activeSessionId
            : validSessions[0]?.id ?? null,
      };
    }

    // Seamless migration from single-session v1 storage
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        conversationId?: string | null;
        messages?: ChatMessage[];
      };
      const messages = Array.isArray(legacy.messages) ? legacy.messages : [];
      if (messages.length > 0 || legacy.conversationId) {
        const migrated: ChatSession = {
          id: "session-migrated",
          conversationId:
            typeof legacy.conversationId === "string"
              ? legacy.conversationId
              : null,
          title: deriveTitleFromMessages(messages),
          messages,
          updatedAt: Date.now(),
        };
        return {
          sessions: [migrated],
          activeSessionId: migrated.id,
        };
      }
    }
  } catch {
    // Ignore storage parse or private-mode errors
  }

  return { sessions: [], activeSessionId: null };
}

export function saveSessionsStorage(data: StoredSessionsData): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredSessionsData = {
      sessions: sanitizeSessions(data.sessions),
      activeSessionId: data.activeSessionId,
    };
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearSessionsStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
