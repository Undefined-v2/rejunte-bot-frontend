"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { ApiError, chatApi, NETWORK_ERROR_MESSAGE } from "../api/chatApi";
import { mockChatApi } from "../api/mockChatApi";
import {
  clearSessionsStorage,
  loadSessionsStorage,
  saveSessionsStorage,
} from "../lib/storage";
import { detectAttachmentKind } from "../lib/validateFiles";
import type {
  AttachmentPreview,
  ChatApiClient,
  ChatError,
  ChatMessage,
  ChatProgress,
  ChatResponse,
  ChatSession,
  ChatState,
} from "../types";

export interface DraftPayload {
  text: string;
  files: File[];
}

export interface UseChatOptions {
  apiClient?: ChatApiClient;
  onRestoreDraft?: (draft: DraftPayload) => void;
}

const DEFAULT_SESSION_TITLE = "Nuevo chat";

function createEmptySession(id?: string, updatedAt?: number): ChatSession {
  return {
    id:
      id ??
      `session-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    conversationId: null,
    title: DEFAULT_SESSION_TITLE,
    messages: [],
    updatedAt: updatedAt ?? Date.now(),
  };
}

function getActiveSession(
  sessions: ChatSession[],
  activeSessionId: string
): ChatSession {
  return (
    sessions.find((s) => s.id === activeSessionId) ??
    sessions[0] ??
    createEmptySession("session-initial", 0)
  );
}

function deriveUserTitle(text: string, attachments: AttachmentPreview[]): string {
  const trimmed = text.trim();
  if (trimmed) {
    return trimmed.length > 44 ? `${trimmed.slice(0, 44)}…` : trimmed;
  }
  if (attachments.length > 0) {
    const first = attachments[0].kind;
    if (first === "image") return "Foto de ingredientes";
    if (first === "video") return "Video de cocina";
    return "Audio de ingredientes";
  }
  return DEFAULT_SESSION_TITLE;
}

function withSyncedActive(
  sessions: ChatSession[],
  activeSessionId: string,
  status: ChatState["status"],
  progress: ChatProgress | null,
  error: ChatError | null
): ChatState {
  const safeSessions =
    sessions.length > 0 ? sessions : [createEmptySession("session-initial", 0)];
  const active = getActiveSession(safeSessions, activeSessionId);
  return {
    sessions: safeSessions,
    activeSessionId: active.id,
    conversationId: active.conversationId,
    messages: active.messages,
    status,
    progress,
    error,
  };
}

function sortSessionsByRecent(sessions: ChatSession[]): ChatSession[] {
  return [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
}

type ChatAction =
  | {
      type: "HYDRATE";
      sessions: ChatSession[];
      activeSessionId: string | null;
    }
  | { type: "CREATE_SESSION"; session: ChatSession }
  | { type: "SELECT_SESSION"; sessionId: string }
  | { type: "DELETE_SESSION"; sessionId: string }
  | { type: "SEND_START"; sessionId: string; userMessage: ChatMessage }
  | { type: "SEND_PROGRESS"; progress: ChatProgress }
  | {
      type: "SEND_SUCCESS";
      sessionId: string;
      conversationId: string;
      assistantMessage: ChatMessage;
    }
  | {
      type: "SEND_ERROR";
      sessionId: string;
      removeMessageId: string;
      error: ChatError;
    }
  | { type: "SEND_CANCEL"; sessionId: string; removeMessageId: string }
  | { type: "DISMISS_ERROR" }
  | { type: "RESET_ACTIVE" };

function createInitialState(): ChatState {
  const initial = createEmptySession("session-initial", 0);
  return {
    sessions: [initial],
    activeSessionId: initial.id,
    conversationId: null,
    messages: [],
    status: "idle",
    progress: null,
    error: null,
  };
}

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "HYDRATE": {
      if (action.sessions.length === 0) return state;
      const sorted = sortSessionsByRecent(action.sessions);
      const targetId = action.activeSessionId ?? sorted[0].id;
      return withSyncedActive(sorted, targetId, "idle", null, null);
    }

    case "CREATE_SESSION": {
      const existingEmpty = state.sessions.find(
        (s) => s.messages.length === 0 && s.conversationId === null
      );
      if (existingEmpty) {
        return withSyncedActive(
          state.sessions,
          existingEmpty.id,
          "idle",
          null,
          null
        );
      }
      const nextSessions = [action.session, ...state.sessions];
      return withSyncedActive(
        nextSessions,
        action.session.id,
        "idle",
        null,
        null
      );
    }

    case "SELECT_SESSION": {
      return withSyncedActive(
        state.sessions,
        action.sessionId,
        "idle",
        null,
        null
      );
    }

    case "DELETE_SESSION": {
      const remaining = state.sessions.filter((s) => s.id !== action.sessionId);
      if (remaining.length === 0) {
        const fresh = createEmptySession();
        return withSyncedActive([fresh], fresh.id, "idle", null, null);
      }
      const nextActiveId =
        state.activeSessionId === action.sessionId
          ? remaining[0].id
          : state.activeSessionId;
      return withSyncedActive(remaining, nextActiveId, "idle", null, null);
    }

    case "SEND_START": {
      const now = Date.now();
      const updated = state.sessions.map((s) => {
        if (s.id !== action.sessionId) return s;
        const nextTitle =
          s.title === DEFAULT_SESSION_TITLE &&
          action.userMessage.role === "user"
            ? deriveUserTitle(
                action.userMessage.text,
                action.userMessage.attachments
              )
            : s.title;
        return {
          ...s,
          title: nextTitle,
          messages: [...s.messages, action.userMessage],
          updatedAt: now,
        };
      });
      return withSyncedActive(
        sortSessionsByRecent(updated),
        state.activeSessionId,
        "sending",
        null,
        null
      );
    }

    case "SEND_PROGRESS": {
      if (state.status !== "sending") return state;
      return {
        ...state,
        progress: action.progress,
      };
    }

    case "SEND_SUCCESS": {
      const now = Date.now();
      const updated = state.sessions.map((s) => {
        if (s.id !== action.sessionId) return s;
        const hasRecipesAlready = s.messages.some(
          (m) => m.role === "assistant" && m.response.recipes.length > 0
        );
        const newFirstRecipe =
          action.assistantMessage.role === "assistant"
            ? action.assistantMessage.response.recipes[0]?.name
            : undefined;
        const nextTitle =
          !hasRecipesAlready && newFirstRecipe ? newFirstRecipe : s.title;
        return {
          ...s,
          conversationId: action.conversationId,
          title: nextTitle,
          messages: [...s.messages, action.assistantMessage],
          updatedAt: now,
        };
      });
      return withSyncedActive(
        sortSessionsByRecent(updated),
        state.activeSessionId,
        "idle",
        null,
        null
      );
    }

    case "SEND_ERROR": {
      const updated = state.sessions.map((s) => {
        if (s.id !== action.sessionId) return s;
        const nextMessages = s.messages.filter(
          (m) => m.id !== action.removeMessageId
        );
        return {
          ...s,
          title: nextMessages.length === 0 ? DEFAULT_SESSION_TITLE : s.title,
          messages: nextMessages,
        };
      });
      return withSyncedActive(
        updated,
        state.activeSessionId,
        "error",
        null,
        action.error
      );
    }

    case "SEND_CANCEL": {
      const updated = state.sessions.map((s) => {
        if (s.id !== action.sessionId) return s;
        const nextMessages = s.messages.filter(
          (m) => m.id !== action.removeMessageId
        );
        return {
          ...s,
          title: nextMessages.length === 0 ? DEFAULT_SESSION_TITLE : s.title,
          messages: nextMessages,
        };
      });
      return withSyncedActive(
        updated,
        state.activeSessionId,
        "idle",
        null,
        null
      );
    }

    case "DISMISS_ERROR":
      return {
        ...state,
        status: state.status === "error" ? "idle" : state.status,
        error: null,
      };

    case "RESET_ACTIVE": {
      const updated = state.sessions.map((s) => {
        if (s.id !== state.activeSessionId) return s;
        return {
          ...s,
          conversationId: null,
          title: DEFAULT_SESSION_TITLE,
          messages: [],
          updatedAt: Date.now(),
        };
      });
      return withSyncedActive(
        updated,
        state.activeSessionId,
        "idle",
        null,
        null
      );
    }

    default:
      return state;
  }
}

function getDefaultApiClient(): ChatApiClient {
  return process.env.NEXT_PUBLIC_USE_MOCK === "true" ? mockChatApi : chatApi;
}

function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function createAttachmentPreviews(files: File[]): AttachmentPreview[] {
  return files.map((file) => ({
    name: file.name,
    kind: detectAttachmentKind(file) ?? "image",
    url:
      typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(file)
        : undefined,
  }));
}

export function useChat(options: UseChatOptions = {}) {
  const api = options.apiClient ?? getDefaultApiClient();
  const [state, dispatch] = useReducer(
    chatReducer,
    undefined,
    createInitialState
  );

  const stateRef = useRef(state);
  const onRestoreDraftRef = useRef(options.onRestoreDraft);
  const sendMessageRef = useRef<
    ((payload: DraftPayload) => Promise<boolean>) | null
  >(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const createdUrlsRef = useRef<string[]>([]);
  const hydratedRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    onRestoreDraftRef.current = options.onRestoreDraft;
  }, [options.onRestoreDraft]);

  // Hydrate persisted sessions on client mount
  useEffect(() => {
    const stored = loadSessionsStorage();
    if (stored.sessions.length > 0) {
      dispatch({
        type: "HYDRATE",
        sessions: stored.sessions,
        activeSessionId: stored.activeSessionId,
      });
    }
    hydratedRef.current = true;
  }, []);

  // Persist sessions to localStorage cache
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (state.status === "sending") return;
    const hasAnyContent = state.sessions.some(
      (s) => s.messages.length > 0 || s.conversationId !== null
    );
    if (!hasAnyContent) {
      clearSessionsStorage();
    } else {
      saveSessionsStorage({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
      });
    }
  }, [state.sessions, state.activeSessionId, state.status]);

  // Cleanup object URLs and abort in-flight request on unmount
  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      abortControllerRef.current?.abort();
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const sendMessage = useCallback(
    async ({ text, files = [] }: DraftPayload): Promise<boolean> => {
      const trimmed = text.trim();
      if (!trimmed && files.length === 0) return false;
      if (stateRef.current.status === "sending") return false;

      const targetSessionId = stateRef.current.activeSessionId;
      const targetConversationId = stateRef.current.conversationId;

      const userMessageId = `user-${Date.now()}-${Math.random()
        .toString(16)
        .slice(2, 7)}`;
      const attachments = createAttachmentPreviews(files);
      for (const att of attachments) {
        if (att.url) createdUrlsRef.current.push(att.url);
      }

      const userMessage: ChatMessage = {
        id: userMessageId,
        role: "user",
        text: trimmed,
        attachments,
        time: getCurrentTimeLabel(),
      };

      const controller = new AbortController();
      abortControllerRef.current = controller;

      dispatch({
        type: "SEND_START",
        sessionId: targetSessionId,
        userMessage,
      });

      try {
        const response: ChatResponse = await api.sendMessageStream(
          {
            conversationId: targetConversationId,
            text: trimmed,
            files,
          },
          (progress) => {
            dispatch({ type: "SEND_PROGRESS", progress });
          },
          controller.signal
        );

        abortControllerRef.current = null;

        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
          role: "assistant",
          response,
          time: getCurrentTimeLabel(),
        };

        dispatch({
          type: "SEND_SUCCESS",
          sessionId: targetSessionId,
          conversationId: response.conversationId,
          assistantMessage,
        });
        return true;
      } catch (err) {
        abortControllerRef.current = null;

        for (const att of attachments) {
          if (att.url) URL.revokeObjectURL(att.url);
        }

        if (err instanceof DOMException && err.name === "AbortError") {
          dispatch({
            type: "SEND_CANCEL",
            sessionId: targetSessionId,
            removeMessageId: userMessageId,
          });
          onRestoreDraftRef.current?.({ text, files });
          return false;
        }

        const errorMessage =
          err instanceof ApiError ? err.detail : NETWORK_ERROR_MESSAGE;
        const retryable = err instanceof ApiError ? err.retryable : true;

        onRestoreDraftRef.current?.({ text, files });

        dispatch({
          type: "SEND_ERROR",
          sessionId: targetSessionId,
          removeMessageId: userMessageId,
          error: {
            message: errorMessage,
            retryable,
            retry: () => {
              void sendMessageRef.current?.({ text, files });
            },
          },
        });
        return false;
      }
    },
    [api]
  );

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  const cancelRequest = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const dismissError = useCallback(() => {
    dispatch({ type: "DISMISS_ERROR" });
  }, []);

  const createSession = useCallback(() => {
    abortControllerRef.current?.abort();
    dispatch({ type: "CREATE_SESSION", session: createEmptySession() });
  }, []);

  const selectSession = useCallback((sessionId: string) => {
    if (stateRef.current.status === "sending") return;
    dispatch({ type: "SELECT_SESSION", sessionId });
  }, []);

  const deleteSession = useCallback(
    async (sessionId: string) => {
      if (stateRef.current.activeSessionId === sessionId) {
        abortControllerRef.current?.abort();
      }
      const target = stateRef.current.sessions.find((s) => s.id === sessionId);
      if (target?.conversationId) {
        await api.resetConversation(target.conversationId);
      }
      dispatch({ type: "DELETE_SESSION", sessionId });
    },
    [api]
  );

  const resetConversation = useCallback(async () => {
    abortControllerRef.current?.abort();
    const currentId = stateRef.current.conversationId;
    if (currentId) {
      await api.resetConversation(currentId);
    }
    dispatch({ type: "RESET_ACTIVE" });
  }, [api]);

  const activeSession = getActiveSession(state.sessions, state.activeSessionId);

  return {
    ...state,
    activeSession,
    sendMessage,
    cancelRequest,
    dismissError,
    createSession,
    selectSession,
    deleteSession,
    resetConversation,
  };
}
