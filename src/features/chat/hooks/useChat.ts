"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { ApiError, chatApi, NETWORK_ERROR_MESSAGE } from "../api/chatApi";
import { mockChatApi } from "../api/mockChatApi";
import {
  clearConversationsStorage,
  loadConversationsStorage,
  saveConversationsStorage,
} from "../lib/storage";
import { detectAttachmentKind } from "../lib/validateFiles";
import type {
  AttachmentPreview,
  ChatApiClient,
  ChatError,
  ChatMessage,
  ChatProgress,
  ChatResponse,
  ChatState,
  Conversation,
} from "../types";

export interface DraftPayload {
  text: string;
  files: File[];
  confirmTranscript?: boolean;
}

export interface ConversationRuntime {
  status: "idle" | "sending" | "error";
  progress: ChatProgress | null;
  error: ChatError | null;
  pendingMessageId: string | null;
}

export interface UseChatOptions {
  apiClient?: ChatApiClient;
  onRestoreDraft?: (draft: DraftPayload) => void;
}

const DEFAULT_CONVERSATION_TITLE = "Nuevo chat";

const IDLE_RUNTIME: ConversationRuntime = {
  status: "idle",
  progress: null,
  error: null,
  pendingMessageId: null,
};

interface InternalChatState extends ChatState {
  runtimeByConversation: Record<string, ConversationRuntime>;
}

function createEmptyConversation(
  id?: string,
  updatedAt?: number
): Conversation {
  return {
    id:
      id ??
      `conv-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    conversationId: null,
    title: DEFAULT_CONVERSATION_TITLE,
    messages: [],
    updatedAt: updatedAt ?? Date.now(),
  };
}

function getActiveConversation(
  conversations: Conversation[],
  activeConversationId: string
): Conversation {
  return (
    conversations.find((c) => c.id === activeConversationId) ??
    conversations[0] ??
    createEmptyConversation("conv-initial", 0)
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
  return DEFAULT_CONVERSATION_TITLE;
}

function sortConversationsByRecent(
  conversations: Conversation[]
): Conversation[] {
  return [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
}

function withSyncedActive(
  conversations: Conversation[],
  activeConversationId: string,
  runtimeByConversation: Record<string, ConversationRuntime>
): InternalChatState {
  const safeConversations =
    conversations.length > 0
      ? conversations
      : [createEmptyConversation("conv-initial", 0)];
  const active = getActiveConversation(safeConversations, activeConversationId);
  const activeRuntime = runtimeByConversation[active.id] ?? IDLE_RUNTIME;

  return {
    conversations: safeConversations,
    activeConversationId: active.id,
    conversationId: active.conversationId,
    messages: active.messages,
    status: activeRuntime.status,
    progress: activeRuntime.progress,
    error: activeRuntime.error,
    runtimeByConversation,
  };
}

type ChatAction =
  | {
      type: "HYDRATE";
      conversations: Conversation[];
      activeConversationId: string | null;
    }
  | { type: "CREATE_CONVERSATION"; conversation: Conversation }
  | { type: "SELECT_CONVERSATION"; id: string }
  | { type: "DELETE_CONVERSATION"; id: string }
  | { type: "SEND_START"; id: string; userMessage: ChatMessage }
  | { type: "SEND_PROGRESS"; id: string; progress: ChatProgress }
  | {
      type: "SEND_SUCCESS";
      id: string;
      conversationId: string;
      assistantMessage: ChatMessage;
    }
  | {
      type: "SEND_ERROR";
      id: string;
      removeMessageId: string;
      error: ChatError;
    }
  | { type: "SEND_CANCEL"; id: string; removeMessageId: string }
  | { type: "DISMISS_ERROR"; id: string }
  | { type: "RESET_ACTIVE" };

function createInitialState(): InternalChatState {
  const initial = createEmptyConversation("conv-initial", 0);
  return {
    conversations: [initial],
    activeConversationId: initial.id,
    conversationId: null,
    messages: [],
    status: "idle",
    progress: null,
    error: null,
    runtimeByConversation: {},
  };
}

function chatReducer(
  state: InternalChatState,
  action: ChatAction
): InternalChatState {
  switch (action.type) {
    case "HYDRATE": {
      if (action.conversations.length === 0) return state;
      const sorted = sortConversationsByRecent(action.conversations);
      const targetId = action.activeConversationId ?? sorted[0].id;
      return withSyncedActive(sorted, targetId, state.runtimeByConversation);
    }

    case "CREATE_CONVERSATION": {
      const existingEmpty = state.conversations.find(
        (c) =>
          c.messages.length === 0 &&
          c.conversationId === null &&
          (state.runtimeByConversation[c.id]?.status ?? "idle") === "idle"
      );
      if (existingEmpty) {
        return withSyncedActive(
          state.conversations,
          existingEmpty.id,
          state.runtimeByConversation
        );
      }
      const nextConversations = [action.conversation, ...state.conversations];
      return withSyncedActive(
        nextConversations,
        action.conversation.id,
        state.runtimeByConversation
      );
    }

    case "SELECT_CONVERSATION": {
      return withSyncedActive(
        state.conversations,
        action.id,
        state.runtimeByConversation
      );
    }

    case "DELETE_CONVERSATION": {
      const remaining = state.conversations.filter((c) => c.id !== action.id);
      const nextRuntime = { ...state.runtimeByConversation };
      delete nextRuntime[action.id];

      if (remaining.length === 0) {
        const fresh = createEmptyConversation();
        return withSyncedActive([fresh], fresh.id, nextRuntime);
      }
      const nextActiveId =
        state.activeConversationId === action.id
          ? remaining[0].id
          : state.activeConversationId;
      return withSyncedActive(remaining, nextActiveId, nextRuntime);
    }

    case "SEND_START": {
      const now = Date.now();
      const updated = state.conversations.map((c) => {
        if (c.id !== action.id) return c;
        const nextTitle =
          c.title === DEFAULT_CONVERSATION_TITLE &&
          action.userMessage.role === "user"
            ? deriveUserTitle(
                action.userMessage.text,
                action.userMessage.attachments
              )
            : c.title;
        return {
          ...c,
          title: nextTitle,
          messages: [...c.messages, action.userMessage],
          updatedAt: now,
        };
      });
      const nextRuntime: Record<string, ConversationRuntime> = {
        ...state.runtimeByConversation,
        [action.id]: {
          status: "sending",
          progress: null,
          error: null,
          pendingMessageId: action.userMessage.id,
        },
      };
      return withSyncedActive(
        sortConversationsByRecent(updated),
        state.activeConversationId,
        nextRuntime
      );
    }

    case "SEND_PROGRESS": {
      const currentRuntime = state.runtimeByConversation[action.id];
      if (!currentRuntime || currentRuntime.status !== "sending") return state;
      // Always display the latest progress event without assuming stage order
      const nextRuntime: Record<string, ConversationRuntime> = {
        ...state.runtimeByConversation,
        [action.id]: {
          ...currentRuntime,
          progress: action.progress,
        },
      };
      return withSyncedActive(
        state.conversations,
        state.activeConversationId,
        nextRuntime
      );
    }

    case "SEND_SUCCESS": {
      const now = Date.now();
      const updated = state.conversations.map((c) => {
        if (c.id !== action.id) return c;
        const hasRecipesAlready = c.messages.some(
          (m) => m.role === "assistant" && m.response.recipes.length > 0
        );
        const newFirstRecipe =
          action.assistantMessage.role === "assistant"
            ? action.assistantMessage.response.recipes[0]?.name
            : undefined;
        const nextTitle =
          !hasRecipesAlready && newFirstRecipe ? newFirstRecipe : c.title;
        return {
          ...c,
          conversationId: action.conversationId,
          title: nextTitle,
          messages: [...c.messages, action.assistantMessage],
          updatedAt: now,
        };
      });
      const nextRuntime: Record<string, ConversationRuntime> = {
        ...state.runtimeByConversation,
        [action.id]: IDLE_RUNTIME,
      };
      return withSyncedActive(
        sortConversationsByRecent(updated),
        state.activeConversationId,
        nextRuntime
      );
    }

    case "SEND_ERROR": {
      const updated = state.conversations.map((c) => {
        if (c.id !== action.id) return c;
        const nextMessages = c.messages.filter(
          (m) => m.id !== action.removeMessageId
        );
        return {
          ...c,
          title:
            nextMessages.length === 0 ? DEFAULT_CONVERSATION_TITLE : c.title,
          messages: nextMessages,
        };
      });
      const nextRuntime: Record<string, ConversationRuntime> = {
        ...state.runtimeByConversation,
        [action.id]: {
          status: "error",
          progress: null,
          error: action.error,
          pendingMessageId: null,
        },
      };
      return withSyncedActive(updated, state.activeConversationId, nextRuntime);
    }

    case "SEND_CANCEL": {
      const updated = state.conversations.map((c) => {
        if (c.id !== action.id) return c;
        const nextMessages = c.messages.filter(
          (m) => m.id !== action.removeMessageId
        );
        return {
          ...c,
          title:
            nextMessages.length === 0 ? DEFAULT_CONVERSATION_TITLE : c.title,
          messages: nextMessages,
        };
      });
      const nextRuntime: Record<string, ConversationRuntime> = {
        ...state.runtimeByConversation,
        [action.id]: IDLE_RUNTIME,
      };
      return withSyncedActive(updated, state.activeConversationId, nextRuntime);
    }

    case "DISMISS_ERROR": {
      const currentRuntime =
        state.runtimeByConversation[action.id] ?? IDLE_RUNTIME;
      const nextRuntime: Record<string, ConversationRuntime> = {
        ...state.runtimeByConversation,
        [action.id]: {
          ...currentRuntime,
          status:
            currentRuntime.status === "error" ? "idle" : currentRuntime.status,
          error: null,
        },
      };
      return withSyncedActive(
        state.conversations,
        state.activeConversationId,
        nextRuntime
      );
    }

    case "RESET_ACTIVE": {
      const updated = state.conversations.map((c) => {
        if (c.id !== state.activeConversationId) return c;
        return {
          ...c,
          conversationId: null,
          title: DEFAULT_CONVERSATION_TITLE,
          messages: [],
          updatedAt: Date.now(),
        };
      });
      const nextRuntime: Record<string, ConversationRuntime> = {
        ...state.runtimeByConversation,
        [state.activeConversationId]: IDLE_RUNTIME,
      };
      return withSyncedActive(updated, state.activeConversationId, nextRuntime);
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
  const sendToConversationRef = useRef<
    ((id: string, payload: DraftPayload) => Promise<boolean>) | null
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

  // Hydrate persisted conversations on client mount
  useEffect(() => {
    const stored = loadConversationsStorage();
    if (stored.conversations.length > 0) {
      dispatch({
        type: "HYDRATE",
        conversations: stored.conversations,
        activeConversationId: stored.activeConversationId,
      });
    }
    hydratedRef.current = true;
  }, []);

  // Persist settled messages to localStorage (stripping in-flight optimistic messages)
  useEffect(() => {
    if (!hydratedRef.current) return;

    const persistable = state.conversations.map((conv) => {
      const pendingId = state.runtimeByConversation[conv.id]?.pendingMessageId;
      if (!pendingId) return conv;
      return {
        ...conv,
        messages: conv.messages.filter((m) => m.id !== pendingId),
      };
    });

    const hasAnyContent = persistable.some(
      (c) => c.messages.length > 0 || c.conversationId !== null
    );
    if (!hasAnyContent) {
      clearConversationsStorage();
    } else {
      saveConversationsStorage({
        conversations: persistable,
        activeConversationId: state.activeConversationId,
      });
    }
  }, [
    state.conversations,
    state.activeConversationId,
    state.runtimeByConversation,
  ]);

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

  const sendMessageToConversation = useCallback(
    async (
      targetId: string,
      { text, files = [], confirmTranscript = false }: DraftPayload
    ): Promise<boolean> => {
      const trimmed = text.trim();
      const effectiveFiles = confirmTranscript ? [] : files;
      if (!confirmTranscript && !trimmed && effectiveFiles.length === 0) {
        return false;
      }

      const currentRuntime =
        stateRef.current.runtimeByConversation[targetId] ?? IDLE_RUNTIME;
      if (currentRuntime.status === "sending") return false;

      const targetConv = stateRef.current.conversations.find(
        (c) => c.id === targetId
      );
      const targetConversationId = targetConv?.conversationId ?? null;

      const userMessageId = `user-${Date.now()}-${Math.random()
        .toString(16)
        .slice(2, 7)}`;
      const attachments = createAttachmentPreviews(effectiveFiles);
      for (const att of attachments) {
        if (att.url) createdUrlsRef.current.push(att.url);
      }

      const userMessage: ChatMessage = {
        id: userMessageId,
        role: "user",
        text: trimmed || (confirmTranscript ? "Sí, es eso" : ""),
        attachments,
        time: getCurrentTimeLabel(),
      };

      const controller = new AbortController();
      abortControllersRef.current.set(targetId, controller);

      dispatch({
        type: "SEND_START",
        id: targetId,
        userMessage,
      });

      try {
        const response: ChatResponse = await api.sendMessageStream(
          {
            conversationId: targetConversationId,
            text: trimmed,
            files: effectiveFiles,
            confirmTranscript: confirmTranscript || undefined,
          },
          (progress) => {
            dispatch({
              type: "SEND_PROGRESS",
              id: targetId,
              progress,
            });
          },
          controller.signal
        );

        abortControllersRef.current.delete(targetId);

        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
          role: "assistant",
          response,
          time: getCurrentTimeLabel(),
        };

        dispatch({
          type: "SEND_SUCCESS",
          id: targetId,
          conversationId: response.conversationId,
          assistantMessage,
        });
        return true;
      } catch (err) {
        abortControllersRef.current.delete(targetId);

        for (const att of attachments) {
          if (att.url) URL.revokeObjectURL(att.url);
        }

        const isStillActive =
          stateRef.current.activeConversationId === targetId;

        if (err instanceof DOMException && err.name === "AbortError") {
          dispatch({
            type: "SEND_CANCEL",
            id: targetId,
            removeMessageId: userMessageId,
          });
          if (isStillActive && !confirmTranscript) {
            onRestoreDraftRef.current?.({ text, files: effectiveFiles });
          }
          return false;
        }

        const errorMessage =
          err instanceof ApiError ? err.detail : NETWORK_ERROR_MESSAGE;
        const retryable = err instanceof ApiError ? err.retryable : true;
        const suggestReRecord =
          confirmTranscript && err instanceof ApiError && err.status === 400;

        if (isStillActive && !confirmTranscript) {
          onRestoreDraftRef.current?.({ text, files: effectiveFiles });
        }

        dispatch({
          type: "SEND_ERROR",
          id: targetId,
          removeMessageId: userMessageId,
          error: {
            message: errorMessage,
            retryable,
            suggestReRecord,
            retry: () => {
              void sendToConversationRef.current?.(targetId, {
                text,
                files: effectiveFiles,
                confirmTranscript,
              });
            },
          },
        });
        return false;
      }
    },
    [api]
  );

  useEffect(() => {
    sendToConversationRef.current = sendMessageToConversation;
  }, [sendMessageToConversation]);

  const sendMessage = useCallback(
    async (payload: DraftPayload): Promise<boolean> => {
      return sendMessageToConversation(
        stateRef.current.activeConversationId,
        payload
      );
    },
    [sendMessageToConversation]
  );

  const cancelRequest = useCallback(() => {
    const activeId = stateRef.current.activeConversationId;
    abortControllersRef.current.get(activeId)?.abort();
  }, []);

  const dismissError = useCallback(() => {
    dispatch({
      type: "DISMISS_ERROR",
      id: stateRef.current.activeConversationId,
    });
  }, []);

  const createConversation = useCallback(() => {
    dispatch({
      type: "CREATE_CONVERSATION",
      conversation: createEmptyConversation(),
    });
  }, []);

  const selectConversation = useCallback((id: string) => {
    dispatch({ type: "SELECT_CONVERSATION", id });
  }, []);

  const deleteConversation = useCallback(
    async (id: string) => {
      abortControllersRef.current.get(id)?.abort();
      abortControllersRef.current.delete(id);

      const target = stateRef.current.conversations.find((c) => c.id === id);
      if (target?.conversationId) {
        await api.resetConversation(target.conversationId);
      }
      dispatch({ type: "DELETE_CONVERSATION", id });
    },
    [api]
  );

  const resetConversation = useCallback(async () => {
    const activeId = stateRef.current.activeConversationId;
    abortControllersRef.current.get(activeId)?.abort();
    abortControllersRef.current.delete(activeId);

    const currentId = stateRef.current.conversationId;
    if (currentId) {
      await api.resetConversation(currentId);
    }
    dispatch({ type: "RESET_ACTIVE" });
  }, [api]);

  const activeConversation = getActiveConversation(
    state.conversations,
    state.activeConversationId
  );

  return {
    conversations: state.conversations,
    activeConversationId: state.activeConversationId,
    activeConversation,
    conversationId: state.conversationId,
    messages: state.messages,
    status: state.status,
    progress: state.progress,
    error: state.error,
    runtimeByConversation: state.runtimeByConversation,
    sendMessage,
    cancelRequest,
    dismissError,
    createConversation,
    selectConversation,
    deleteConversation,
    resetConversation,
  };
}
