"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { ApiError, chatApi, NETWORK_ERROR_MESSAGE } from "@/api/chatApi";
import { mockChatApi } from "@/api/mockChatApi";
import type {
  AttachmentPreview,
  ChatApiClient,
  ChatError,
  ChatMessage,
  ChatResponse,
  ChatState,
} from "@/api/types";
import {
  clearChatStorage,
  loadChatStorage,
  saveChatStorage,
} from "@/lib/storage";
import { detectAttachmentKind } from "@/lib/validateFiles";

export interface DraftPayload {
  text: string;
  files: File[];
}

export interface UseChatOptions {
  apiClient?: ChatApiClient;
  onRestoreDraft?: (draft: DraftPayload) => void;
}

type ChatAction =
  | {
      type: "HYDRATE";
      conversationId: string | null;
      messages: ChatMessage[];
    }
  | { type: "SEND_START"; userMessage: ChatMessage }
  | {
      type: "SEND_SUCCESS";
      conversationId: string;
      assistantMessage: ChatMessage;
    }
  | { type: "SEND_ERROR"; removeMessageId: string; error: ChatError }
  | { type: "SEND_CANCEL"; removeMessageId: string }
  | { type: "DISMISS_ERROR" }
  | { type: "RESET" };

const INITIAL_STATE: ChatState = {
  conversationId: null,
  messages: [],
  status: "idle",
  error: null,
};

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        conversationId: action.conversationId,
        messages: action.messages,
      };
    case "SEND_START":
      return {
        ...state,
        messages: [...state.messages, action.userMessage],
        status: "sending",
        error: null,
      };
    case "SEND_SUCCESS":
      return {
        ...state,
        conversationId: action.conversationId,
        messages: [...state.messages, action.assistantMessage],
        status: "idle",
        error: null,
      };
    case "SEND_ERROR":
      return {
        ...state,
        messages: state.messages.filter((m) => m.id !== action.removeMessageId),
        status: "error",
        error: action.error,
      };
    case "SEND_CANCEL":
      return {
        ...state,
        messages: state.messages.filter((m) => m.id !== action.removeMessageId),
        status: "idle",
        error: null,
      };
    case "DISMISS_ERROR":
      return {
        ...state,
        status: state.status === "error" ? "idle" : state.status,
        error: null,
      };
    case "RESET":
      return INITIAL_STATE;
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
  const [state, dispatch] = useReducer(chatReducer, INITIAL_STATE);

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

  // Hydrate persisted conversation on client mount
  useEffect(() => {
    const stored = loadChatStorage();
    if (stored.conversationId || stored.messages.length > 0) {
      dispatch({
        type: "HYDRATE",
        conversationId: stored.conversationId,
        messages: stored.messages,
      });
    }
    hydratedRef.current = true;
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (state.status === "sending") return;
    if (state.conversationId === null && state.messages.length === 0) {
      clearChatStorage();
    } else {
      saveChatStorage({
        conversationId: state.conversationId,
        messages: state.messages,
      });
    }
  }, [state.conversationId, state.messages, state.status]);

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

      dispatch({ type: "SEND_START", userMessage });

      try {
        const response: ChatResponse = await api.sendMessage({
          text: trimmed || undefined,
          files: files.length > 0 ? files : undefined,
          conversationId: stateRef.current.conversationId,
          signal: controller.signal,
        });

        abortControllerRef.current = null;

        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
          role: "assistant",
          response,
          time: getCurrentTimeLabel(),
        };

        dispatch({
          type: "SEND_SUCCESS",
          conversationId: response.conversationId,
          assistantMessage,
        });
        return true;
      } catch (err) {
        abortControllerRef.current = null;

        // Revoke previews for the rolled-back optimistic message
        for (const att of attachments) {
          if (att.url) URL.revokeObjectURL(att.url);
        }

        if (err instanceof DOMException && err.name === "AbortError") {
          dispatch({ type: "SEND_CANCEL", removeMessageId: userMessageId });
          onRestoreDraftRef.current?.({ text, files });
          return false;
        }

        const errorMessage =
          err instanceof ApiError ? err.detail : NETWORK_ERROR_MESSAGE;
        const retryable = err instanceof ApiError ? err.retryable : true;

        onRestoreDraftRef.current?.({ text, files });

        dispatch({
          type: "SEND_ERROR",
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

  const resetConversation = useCallback(async () => {
    abortControllerRef.current?.abort();
    const currentId = stateRef.current.conversationId;
    if (currentId) {
      await api.resetConversation(currentId);
    }
    for (const url of createdUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    createdUrlsRef.current = [];
    clearChatStorage();
    dispatch({ type: "RESET" });
  }, [api]);

  return {
    ...state,
    sendMessage,
    cancelRequest,
    dismissError,
    resetConversation,
  };
}
