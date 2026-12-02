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

export interface SessionRuntime {
  status: "idle" | "sending" | "error";
  progress: ChatProgress | null;
  error: ChatError | null;
  pendingMessageId: string | null;
}

export interface UseChatOptions {
  apiClient?: ChatApiClient;
  onRestoreDraft?: (draft: DraftPayload) => void;
}

const DEFAULT_SESSION_TITLE = "Nuevo chat";

const IDLE_RUNTIME: SessionRuntime = {
  status: "idle",
  progress: null,
  error: null,
  pendingMessageId: null,
};

interface InternalChatState extends ChatState {
  runtimeBySession: Record<string, SessionRuntime>;
}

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

function deriveUserTitle(
  text: string,
  attachments: AttachmentPreview[]
): string {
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

function sortSessionsByRecent(sessions: ChatSession[]): ChatSession[] {
  return [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
}

function withSyncedActive(
  sessions: ChatSession[],
  activeSessionId: string,
  runtimeBySession: Record<string, SessionRuntime>
): InternalChatState {
  const safeSessions =
    sessions.length > 0 ? sessions : [createEmptySession("session-initial", 0)];
  const active = getActiveSession(safeSessions, activeSessionId);
  const activeRuntime = runtimeBySession[active.id] ?? IDLE_RUNTIME;

  return {
    sessions: safeSessions,
    activeSessionId: active.id,
    conversationId: active.conversationId,
    messages: active.messages,
    status: activeRuntime.status,
    progress: activeRuntime.progress,
    error: activeRuntime.error,
    runtimeBySession,
  };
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
  | { type: "SEND_PROGRESS"; sessionId: string; progress: ChatProgress }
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
  | { type: "DISMISS_ERROR"; sessionId: string }
  | { type: "RESET_ACTIVE" };

function createInitialState(): InternalChatState {
  const initial = createEmptySession("session-initial", 0);
  return {
    sessions: [initial],
    activeSessionId: initial.id,
    conversationId: null,
    messages: [],
    status: "idle",
    progress: null,
    error: null,
    runtimeBySession: {},
  };
}

function chatReducer(
  state: InternalChatState,
  action: ChatAction
): InternalChatState {
  switch (action.type) {
    case "HYDRATE": {
      if (action.sessions.length === 0) return state;
      const sorted = sortSessionsByRecent(action.sessions);
      const targetId = action.activeSessionId ?? sorted[0].id;
      return withSyncedActive(sorted, targetId, state.runtimeBySession);
    }

    case "CREATE_SESSION": {
      const existingEmpty = state.sessions.find(
        (s) =>
          s.messages.length === 0 &&
          s.conversationId === null &&
          (state.runtimeBySession[s.id]?.status ?? "idle") === "idle"
      );
      if (existingEmpty) {
        return withSyncedActive(
          state.sessions,
          existingEmpty.id,
          state.runtimeBySession
        );
      }
      const nextSessions = [action.session, ...state.sessions];
      return withSyncedActive(
        nextSessions,
        action.session.id,
        state.runtimeBySession
      );
    }

    case "SELECT_SESSION": {
      return withSyncedActive(
        state.sessions,
        action.sessionId,
        state.runtimeBySession
      );
    }

    case "DELETE_SESSION": {
      const remaining = state.sessions.filter((s) => s.id !== action.sessionId);
      const nextRuntime = { ...state.runtimeBySession };
      delete nextRuntime[action.sessionId];

      if (remaining.length === 0) {
        const fresh = createEmptySession();
        return withSyncedActive([fresh], fresh.id, nextRuntime);
      }
      const nextActiveId =
        state.activeSessionId === action.sessionId
          ? remaining[0].id
          : state.activeSessionId;
      return withSyncedActive(remaining, nextActiveId, nextRuntime);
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
      const nextRuntime: Record<string, SessionRuntime> = {
        ...state.runtimeBySession,
        [action.sessionId]: {
          status: "sending",
          progress: null,
          error: null,
          pendingMessageId: action.userMessage.id,
        },
      };
      return withSyncedActive(
        sortSessionsByRecent(updated),
        state.activeSessionId,
        nextRuntime
      );
    }

    case "SEND_PROGRESS": {
      const currentRuntime = state.runtimeBySession[action.sessionId];
      if (!currentRuntime || currentRuntime.status !== "sending") return state;
      const nextRuntime: Record<string, SessionRuntime> = {
        ...state.runtimeBySession,
        [action.sessionId]: {
          ...currentRuntime,
          progress: action.progress,
        },
      };
      return withSyncedActive(
        state.sessions,
        state.activeSessionId,
        nextRuntime
      );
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
      const nextRuntime: Record<string, SessionRuntime> = {
        ...state.runtimeBySession,
        [action.sessionId]: IDLE_RUNTIME,
      };
      return withSyncedActive(
        sortSessionsByRecent(updated),
        state.activeSessionId,
        nextRuntime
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
      const nextRuntime: Record<string, SessionRuntime> = {
        ...state.runtimeBySession,
        [action.sessionId]: {
          status: "error",
          progress: null,
          error: action.error,
          pendingMessageId: null,
        },
      };
      return withSyncedActive(updated, state.activeSessionId, nextRuntime);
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
      const nextRuntime: Record<string, SessionRuntime> = {
        ...state.runtimeBySession,
        [action.sessionId]: IDLE_RUNTIME,
      };
      return withSyncedActive(updated, state.activeSessionId, nextRuntime);
    }

    case "DISMISS_ERROR": {
      const currentRuntime =
        state.runtimeBySession[action.sessionId] ?? IDLE_RUNTIME;
      const nextRuntime: Record<string, SessionRuntime> = {
        ...state.runtimeBySession,
        [action.sessionId]: {
          ...currentRuntime,
          status:
            currentRuntime.status === "error" ? "idle" : currentRuntime.status,
          error: null,
        },
      };
      return withSyncedActive(
        state.sessions,
        state.activeSessionId,
        nextRuntime
      );
    }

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
      const nextRuntime: Record<string, SessionRuntime> = {
        ...state.runtimeBySession,
        [state.activeSessionId]: IDLE_RUNTIME,
      };
      return withSyncedActive(updated, state.activeSessionId, nextRuntime);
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
  const sendToSessionRef = useRef<
    ((sessionId: string, payload: DraftPayload) => Promise<boolean>) | null
  >(null);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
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

  // Persist settled messages to localStorage cache (stripping any in-flight optimistic message)
  useEffect(() => {
    if (!hydratedRef.current) return;

    const persistableSessions = state.sessions.map((session) => {
      const pendingId = state.runtimeBySession[session.id]?.pendingMessageId;
      if (!pendingId) return session;
      return {
        ...session,
        messages: session.messages.filter((m) => m.id !== pendingId),
      };
    });

    const hasAnyContent = persistableSessions.some(
      (s) => s.messages.length > 0 || s.conversationId !== null
    );
    if (!hasAnyContent) {
      clearSessionsStorage();
    } else {
      saveSessionsStorage({
        sessions: persistableSessions,
        activeSessionId: state.activeSessionId,
      });
    }
  }, [state.sessions, state.activeSessionId, state.runtimeBySession]);

  // Cleanup object URLs and abort in-flight requests on unmount
  useEffect(() => {
    const urls = createdUrlsRef.current;
    const controllers = abortControllersRef.current;
    return () => {
      for (const ctrl of controllers.values()) {
        ctrl.abort();
      }
      controllers.clear();
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const sendMessageToSession = useCallback(
    async (
      targetSessionId: string,
      { text, files = [] }: DraftPayload
    ): Promise<boolean> => {
      const trimmed = text.trim();
      if (!trimmed && files.length === 0) return false;

      const currentRuntime =
        stateRef.current.runtimeBySession[targetSessionId] ?? IDLE_RUNTIME;
      if (currentRuntime.status === "sending") return false;

      const targetSession = stateRef.current.sessions.find(
        (s) => s.id === targetSessionId
      );
      const targetConversationId = targetSession?.conversationId ?? null;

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
      abortControllersRef.current.set(targetSessionId, controller);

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
            dispatch({
              type: "SEND_PROGRESS",
              sessionId: targetSessionId,
              progress,
            });
          },
          controller.signal
        );

        abortControllersRef.current.delete(targetSessionId);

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
        abortControllersRef.current.delete(targetSessionId);

        for (const att of attachments) {
          if (att.url) URL.revokeObjectURL(att.url);
        }

        const isStillActive =
          stateRef.current.activeSessionId === targetSessionId;

        if (err instanceof DOMException && err.name === "AbortError") {
          dispatch({
            type: "SEND_CANCEL",
            sessionId: targetSessionId,
            removeMessageId: userMessageId,
          });
          if (isStillActive) {
            onRestoreDraftRef.current?.({ text, files });
          }
          return false;
        }

        const errorMessage =
          err instanceof ApiError ? err.detail : NETWORK_ERROR_MESSAGE;
        const retryable = err instanceof ApiError ? err.retryable : true;

        if (isStillActive) {
          onRestoreDraftRef.current?.({ text, files });
        }

        dispatch({
          type: "SEND_ERROR",
          sessionId: targetSessionId,
          removeMessageId: userMessageId,
          error: {
            message: errorMessage,
            retryable,
            retry: () => {
              void sendToSessionRef.current?.(targetSessionId, { text, files });
            },
          },
        });
        return false;
      }
    },
    [api]
  );

  useEffect(() => {
    sendToSessionRef.current = sendMessageToSession;
  }, [sendMessageToSession]);

  const sendMessage = useCallback(
    async (payload: DraftPayload): Promise<boolean> => {
      return sendMessageToSession(stateRef.current.activeSessionId, payload);
    },
    [sendMessageToSession]
  );

  const cancelRequest = useCallback(() => {
    const activeId = stateRef.current.activeSessionId;
    abortControllersRef.current.get(activeId)?.abort();
  }, []);

  const dismissError = useCallback(() => {
    dispatch({
      type: "DISMISS_ERROR",
      sessionId: stateRef.current.activeSessionId,
    });
  }, []);

  const createSession = useCallback(() => {
    // Does NOT abort in-flight requests in other chats
    dispatch({ type: "CREATE_SESSION", session: createEmptySession() });
  }, []);

  const selectSession = useCallback((sessionId: string) => {
    // Always allowed, even while another chat is resolving in the background
    dispatch({ type: "SELECT_SESSION", sessionId });
  }, []);

  const deleteSession = useCallback(
    async (sessionId: string) => {
      abortControllersRef.current.get(sessionId)?.abort();
      abortControllersRef.current.delete(sessionId);

      const target = stateRef.current.sessions.find((s) => s.id === sessionId);
      if (target?.conversationId) {
        await api.resetConversation(target.conversationId);
      }
      dispatch({ type: "DELETE_SESSION", sessionId });
    },
    [api]
  );

  const resetConversation = useCallback(async () => {
    const activeId = stateRef.current.activeSessionId;
    abortControllersRef.current.get(activeId)?.abort();
    abortControllersRef.current.delete(activeId);

    const currentId = stateRef.current.conversationId;
    if (currentId) {
      await api.resetConversation(currentId);
    }
    dispatch({ type: "RESET_ACTIVE" });
  }, [api]);

  const activeSession = getActiveSession(state.sessions, state.activeSessionId);

  return {
    sessions: state.sessions,
    activeSessionId: state.activeSessionId,
    activeSession,
    conversationId: state.conversationId,
    messages: state.messages,
    status: state.status,
    progress: state.progress,
    error: state.error,
    runtimeBySession: state.runtimeBySession,
    sendMessage,
    cancelRequest,
    dismissError,
    createSession,
    selectSession,
    deleteSession,
    resetConversation,
  };
}
