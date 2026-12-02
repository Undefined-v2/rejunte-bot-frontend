import type {
  ChatApiClient,
  ChatProgress,
  ChatResponse,
  SendMessageInput,
} from "../types";

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Cancelado", "AbortError"));
      return;
    }
    const id = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(id);
      reject(new DOMException("Cancelado", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mock-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export const mockChatApi: ChatApiClient = {
  async sendMessageStream(
    { text = "", files = [], conversationId }: SendMessageInput,
    onProgress: (progress: ChatProgress) => void,
    signal: AbortSignal
  ): Promise<ChatResponse> {
    const nextConversationId = conversationId ?? generateUuid();
    const normalized = text.toLowerCase();
    const hasImage = files.some((f) => f.type.startsWith("image/"));
    const hasVideo = files.some((f) => f.type.startsWith("video/"));
    const hasAudio = files.some((f) => f.type.startsWith("audio/"));

    const analyzingMessage = hasVideo
      ? "Mirando tu video…"
      : hasImage
        ? "Mirando tu foto…"
        : hasAudio
          ? "Escuchando tu audio…"
          : "Leyendo tus ingredientes…";

    await delay(350, signal);
    onProgress({ stage: "analyzing", message: analyzingMessage });

    await delay(950, signal);

    if (normalized.includes("hola") && normalized.length < 15 && files.length === 0) {
      return {
        conversationId: nextConversationId,
        message:
          "¡Hola! Contame qué ingredientes tenés en la heladera o mandame una foto, video o audio y te tiro recetas posibles.",
        detectedIngredients: [],
        recipes: [],
      };
    }

    onProgress({
      stage: "ingredients",
      message: "Ya tengo los ingredientes. Ahora armo las recetas…",
    });

    await delay(950, signal);
    onProgress({
      stage: "recipe",
      message: "Escribiendo la receta 1…",
    });

    if (normalized.includes("sin horno")) {
      await delay(800, signal);
      return {
        conversationId: nextConversationId,
        message: "Dale, te paso una opción bien rica que sale toda en sartén:",
        detectedIngredients: ["Huevos", "Papas", "Cebolla"],
        recipes: [
          {
            name: "Tortilla babé de papas y cebolla en sartén",
            description: "Clásica, dorada por fuera y jugosa por dentro.",
            timeMinutes: 25,
            difficulty: "fácil",
            servings: 2,
            usedIngredients: [
              "3 huevos",
              "2 papas medianas",
              "1 cebolla chica",
              "Aceite y sal",
            ],
            missingIngredients: [],
            steps: [
              "Cortá las papas en láminas finas y la cebolla en pluma.",
              "Cociná todo a fuego medio en sartén con aceite hasta que las papas estén tiernas.",
              "Mezclá con los huevos batidos y sal, volvé a la sartén y cociná 3 minutos por lado.",
            ],
          },
        ],
      };
    }

    if (hasImage || hasVideo) {
      await delay(850, signal);
      onProgress({
        stage: "recipe",
        message: "Escribiendo la receta 2…",
      });
      await delay(800, signal);
      return {
        conversationId: nextConversationId,
        message:
          "Miré lo que mandaste y con esos ingredientes tenés dos opciones buenísimas:",
        detectedIngredients: [
          "Huevos",
          "Tomates maduros",
          "Queso",
          "Pan de campo",
          "Albahaca",
        ],
        recipes: [
          {
            name: "Huevos al tomate en sartén con queso fundido",
            description:
              "Sale en una sola sartén y es ideal para mojar el pan tostado.",
            timeMinutes: 15,
            difficulty: "fácil",
            servings: 2,
            usedIngredients: [
              "2 huevos",
              "2 tomates maduros",
              "80 g de queso",
              "Albahaca fresca",
              "Pan de campo",
            ],
            missingIngredients: [],
            steps: [
              "Cortá los tomates en cubos y saltealos 5 minutos con aceite y una pizca de sal.",
              "Hacé dos huecos en la salsa, rompé los huevos adentro y agregá el queso en trozos.",
              "Tapá 4 minutos hasta que cuaje la clara, sumá albahaca fresca y serví con pan tostado.",
            ],
          },
          {
            name: "Tostón tibio caprese con huevo poché",
            description: "Más liviano y listo en menos de 10 minutos.",
            timeMinutes: 10,
            difficulty: "fácil",
            servings: 1,
            usedIngredients: [
              "2 rodajas de pan de campo",
              "1 tomate",
              "1 huevo",
              "Queso",
              "Albahaca",
            ],
            missingIngredients: ["Aceto balsámico (opcional)"],
            steps: [
              "Tostá el pan de campo hasta que quede bien crocante.",
              "Acomodá rodajas de tomate y queso tibio encima.",
              "Sumá un huevo poché o pasado por agua, albahaca y un hilo de aceite.",
            ],
          },
        ],
      };
    }

    if (hasAudio) {
      await delay(800, signal);
      return {
        conversationId: nextConversationId,
        message: "Escuché tu audio. Con lo que contaste te armé esto:",
        detectedIngredients: ["Fideos", "Ajo", "Limón", "Queso rallado"],
        recipes: [
          {
            name: "Fideos cremosos al limón con ajo dorado",
            description: "Fresco, rápido y con sabor a restaurante.",
            timeMinutes: 14,
            difficulty: "fácil",
            servings: 2,
            usedIngredients: [
              "200 g de fideos",
              "1 diente de ajo",
              "1/2 limón (jugo y ralladura)",
              "Queso rallado",
            ],
            missingIngredients: ["Manteca o aceite de oliva"],
            steps: [
              "Herví los fideos al dente y reservá media taza del agua de cocción.",
              "Dorá suavemente el ajo laminado y sumá la pasta con la ralladura de limón.",
              "Agregá de a poco el agua reservada y el queso rallado hasta lograr una salsa cremosa.",
            ],
          },
        ],
      };
    }

    await delay(850, signal);
    onProgress({
      stage: "recipe",
      message: "Escribiendo la receta 2…",
    });
    await delay(800, signal);

    return {
      conversationId: nextConversationId,
      message: "Con lo que me contaste podés preparar cualquiera de estas dos:",
      detectedIngredients: ["Huevos", "Papas", "Cebolla"],
      recipes: [
        {
          name: "Revuelto gramajo casero",
          description: "Rápido, rendidor y perfecto para resolver la cena.",
          timeMinutes: 20,
          difficulty: "fácil",
          servings: 2,
          usedIngredients: ["2 papas", "1 cebolla", "3 huevos", "Sal y pimienta"],
          missingIngredients: [],
          steps: [
            "Cortá las papas en bastones finitos y doralas bien en sartén.",
            "Sumá la cebolla en tiras y salteá 4 minutos hasta que se ablande.",
            "Bajá el fuego, volcá los huevos apenas batidos y revolvé suave para que quede jugoso.",
          ],
        },
        {
          name: "Papas doradas al horno con cebolla caramelizada",
          description: "Si preferís dejarlo haciéndose tranquilo en el horno.",
          timeMinutes: 35,
          difficulty: "media",
          servings: 2,
          usedIngredients: ["3 papas", "1 cebolla grande", "2 huevos"],
          missingIngredients: ["Romero o tomillo"],
          steps: [
            "Cortá las papas en cuñas y la cebolla en gajos, condimentá con aceite y sal.",
            "Horneá a 200 °C durante 25 minutos hasta que estén doradas.",
            "Serví con huevos a la plancha o mollet por encima.",
          ],
        },
      ],
    };
  },

  async resetConversation(): Promise<void> {
    return;
  },
};
