import type { NutritionInfo, PlateBalance } from "@/features/recipes/types";
import type {
  ChatMessage,
  ChatResponse,
  ChatResponseKind,
  Conversation,
  Recipe,
} from "../types";

const CONVERSATIONS_STORAGE_KEY = "rejunte_chat_conversations_v3";
const LEGACY_V2_STORAGE_KEY = "rejunte_chat_sessions_v2";
const LEGACY_V1_STORAGE_KEY = "rejunte_chat_state_v1";

export interface StoredConversationsData {
  conversations: Conversation[];
  activeConversationId: string | null;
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

function normalizeNutrition(raw: unknown): NutritionInfo | null {
  if (typeof raw !== "object" || raw === null) return null;
  const n = raw as Partial<NutritionInfo>;
  const normalized: NutritionInfo = {
    calories: typeof n.calories === "number" ? n.calories : null,
    carbsGrams: typeof n.carbsGrams === "number" ? n.carbsGrams : null,
    proteinGrams: typeof n.proteinGrams === "number" ? n.proteinGrams : null,
    glutenFree: typeof n.glutenFree === "boolean" ? n.glutenFree : null,
    taccNote: typeof n.taccNote === "string" ? n.taccNote : null,
  };
  const hasAnyValue =
    normalized.calories !== null ||
    normalized.carbsGrams !== null ||
    normalized.proteinGrams !== null ||
    normalized.glutenFree !== null ||
    Boolean(normalized.taccNote);
  return hasAnyValue ? normalized : null;
}

function normalizePlateBalance(raw: unknown): PlateBalance | null {
  if (typeof raw !== "object" || raw === null) return null;
  const p = raw as Partial<PlateBalance>;
  const normalized: PlateBalance = {
    veggiesAndFiber:
      typeof p.veggiesAndFiber === "boolean" ? p.veggiesAndFiber : null,
    protein: typeof p.protein === "boolean" ? p.protein : null,
    carbs: typeof p.carbs === "boolean" ? p.carbs : null,
    healthyFats: typeof p.healthyFats === "boolean" ? p.healthyFats : null,
    pairingTip: typeof p.pairingTip === "string" ? p.pairingTip : null,
  };
  const hasAnyValue =
    normalized.veggiesAndFiber !== null ||
    normalized.protein !== null ||
    normalized.carbs !== null ||
    normalized.healthyFats !== null ||
    Boolean(normalized.pairingTip);
  return hasAnyValue ? normalized : null;
}

function normalizeRecipe(raw: unknown): Recipe {
  const r = (raw ?? {}) as Partial<Recipe>;
  return {
    name: typeof r.name === "string" ? r.name : "Receta",
    description: typeof r.description === "string" ? r.description : null,
    timeMinutes: typeof r.timeMinutes === "number" ? r.timeMinutes : null,
    difficulty: typeof r.difficulty === "string" ? r.difficulty : null,
    servings: typeof r.servings === "number" ? r.servings : null,
    usedIngredients: Array.isArray(r.usedIngredients) ? r.usedIngredients : [],
    missingIngredients: Array.isArray(r.missingIngredients)
      ? r.missingIngredients
      : [],
    steps: Array.isArray(r.steps) ? r.steps : [],
    healthyAlternative: Boolean(r.healthyAlternative),
    nutrition: normalizeNutrition(r.nutrition),
    plateBalance: normalizePlateBalance(r.plateBalance),
  };
}

type LegacyChatResponse = Partial<ChatResponse> & {
  detectedIngredients?: string[];
};

export function migrateChatResponse(raw: unknown): ChatResponse {
  const res = (raw ?? {}) as LegacyChatResponse;
  const recipes = Array.isArray(res.recipes)
    ? res.recipes.map(normalizeRecipe)
    : [];
  const ingredients = Array.isArray(res.ingredients)
    ? res.ingredients
    : Array.isArray(res.detectedIngredients)
      ? res.detectedIngredients
      : [];
  const uncertainIngredients = Array.isArray(res.uncertainIngredients)
    ? res.uncertainIngredients
    : [];

  let kind: ChatResponseKind;
  if (
    res.kind === "recipes" ||
    res.kind === "question" ||
    res.kind === "guide" ||
    res.kind === "transcript"
  ) {
    kind = res.kind;
  } else {
    kind = recipes.length > 0 ? "recipes" : "guide";
  }

  return {
    conversationId:
      typeof res.conversationId === "string" ? res.conversationId : "",
    kind,
    message: typeof res.message === "string" ? res.message : "",
    transcript: typeof res.transcript === "string" ? res.transcript : null,
    ingredients,
    uncertainIngredients,
    recipes,
  };
}

function migrateMessages(messages: unknown): ChatMessage[] {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((m): m is ChatMessage => typeof m === "object" && m !== null)
    .map((msg) => {
      if (msg.role === "assistant") {
        return {
          ...msg,
          response: migrateChatResponse(msg.response),
        };
      }
      return msg;
    });
}

function migrateConversations(rawList: unknown): Conversation[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter(
      (c): c is Conversation =>
        typeof c === "object" &&
        c !== null &&
        typeof (c as Conversation).id === "string" &&
        Array.isArray((c as Conversation).messages)
    )
    .map((c) => ({
      ...c,
      messages: migrateMessages(c.messages),
    }));
}

function sanitizeConversations(conversations: Conversation[]): Conversation[] {
  return conversations.map((conversation) => ({
    ...conversation,
    messages: stripObjectUrls(conversation.messages),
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

export function loadConversationsStorage(): StoredConversationsData {
  if (typeof window === "undefined") {
    return { conversations: [], activeConversationId: null };
  }

  try {
    const rawV3 = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<StoredConversationsData>;
      const conversations = migrateConversations(parsed.conversations);
      return {
        conversations,
        activeConversationId:
          typeof parsed.activeConversationId === "string"
            ? parsed.activeConversationId
            : conversations[0]?.id ?? null,
      };
    }

    // Migrate from v2 (rejunte_chat_sessions_v2)
    const rawV2 = window.localStorage.getItem(LEGACY_V2_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as {
        sessions?: unknown;
        activeSessionId?: string | null;
      };
      const conversations = migrateConversations(parsed.sessions);
      return {
        conversations,
        activeConversationId:
          typeof parsed.activeSessionId === "string"
            ? parsed.activeSessionId
            : conversations[0]?.id ?? null,
      };
    }

    // Migrate from v1 (rejunte_chat_state_v1)
    const rawV1 = window.localStorage.getItem(LEGACY_V1_STORAGE_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as {
        conversationId?: string | null;
        messages?: unknown;
      };
      const messages = migrateMessages(legacy.messages);
      if (messages.length > 0 || legacy.conversationId) {
        const migrated: Conversation = {
          id: "conversation-migrated",
          conversationId:
            typeof legacy.conversationId === "string"
              ? legacy.conversationId
              : null,
          title: deriveTitleFromMessages(messages),
          messages,
          updatedAt: Date.now(),
        };
        return {
          conversations: [migrated],
          activeConversationId: migrated.id,
        };
      }
    }
  } catch {
    // Ignore storage parse or private-mode errors
  }

  return { conversations: [], activeConversationId: null };
}

export function saveConversationsStorage(data: StoredConversationsData): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredConversationsData = {
      conversations: sanitizeConversations(data.conversations),
      activeConversationId: data.activeConversationId,
    };
    window.localStorage.setItem(
      CONVERSATIONS_STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearConversationsStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CONVERSATIONS_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_V2_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_V1_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
