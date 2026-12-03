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
    {
      text = "",
      files = [],
      conversationId,
      confirmTranscript,
    }: SendMessageInput,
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

    await delay(300, signal);
    onProgress({ stage: "analyzing", message: analyzingMessage });

    await delay(800, signal);

    if (hasAudio && !confirmTranscript) {
      const heard = "Tengo fideos, un diente de ajo, queso rallado y medio limón";
      return {
        conversationId: nextConversationId,
        kind: "transcript",
        message: `Entendí esto: «${heard}» ¿Es así? Si algo no está bien, corregime.`,
        transcript: heard,
        ingredients: [],
        uncertainIngredients: [],
        recipes: [],
      };
    }

    if (
      normalized.includes("hola") &&
      normalized.length < 15 &&
      files.length === 0
    ) {
      return {
        conversationId: nextConversationId,
        kind: "guide",
        message:
          "¡Hola! Contame qué ingredientes tenés en casa —con una foto, un audio o por texto— y te armo recetas posibles.",
        ingredients: [],
        uncertainIngredients: [],
        recipes: [],
      };
    }

    if (
      (hasImage || normalized.includes("duda")) &&
      !normalized.includes("sí, es") &&
      !normalized.includes("no tengo")
    ) {
      return {
        conversationId: nextConversationId,
        kind: "question",
        message:
          "Veo huevos y tomates maduros, pero no llego a distinguir bien dos cosas. ¿Me confirmás si son estas?",
        ingredients: ["Huevos", "Tomates maduros", "Pan de campo"],
        uncertainIngredients: ["queso cremoso", "albahaca"],
        recipes: [],
      };
    }

    onProgress({
      stage: "ingredients",
      message: "Ya tengo los ingredientes. Ahora armo las recetas…",
    });

    await delay(800, signal);
    onProgress({
      stage: "recipe",
      message: "Escribiendo la receta 1…",
    });

    if (normalized.includes("pizza") && files.length === 0) {
      await delay(750, signal);
      return {
        conversationId: nextConversationId,
        kind: "recipes",
        message:
          "¡Dale! Para hacer pizza casera vas a necesitar harina, levadura, agua, salsa de tomate y muzzarella.",
        ingredients: [],
        uncertainIngredients: [],
        recipes: [
          {
            name: "Pizza casera",
            description: "Masa aireada con piso crocante y muzzarella bien fundida.",
            timeMinutes: 60,
            difficulty: "fácil",
            servings: 4,
            usedIngredients: [
              "500 g de harina",
              "25 g de levadura",
              "300 ml de agua",
              "1 cucharadita de sal",
              "200 g de salsa de tomate",
              "300 g de muzzarella",
            ],
            missingIngredients: [],
            steps: [
              "Disolvé la levadura en agua tibia, sumá la harina y la sal, y amasá 8 minutos.",
              "Dejá levar tapada 35 minutos hasta duplicar el volumen.",
              "Estirá en pizzera aceitada, agregá salsa y muzzarella, y horneá a fuego fuerte 15 minutos.",
            ],
            healthyAlternative: false,
            nutrition: {
              calories: 520,
              carbsGrams: 64,
              proteinGrams: 22,
              glutenFree: false,
              taccNote: "Con TACC (lleva harina de trigo)",
            },
            plateBalance: {
              veggiesAndFiber: false,
              protein: true,
              carbs: true,
              healthyFats: false,
              pairingTip:
                "Sumale una ensalada rápida de rúcula y tomate con un chorrito de aceite de oliva.",
            },
          },
        ],
      };
    }

    if (normalized.includes("sin horno")) {
      await delay(750, signal);
      return {
        conversationId: nextConversationId,
        kind: "recipes",
        message: "Dale, te paso una opción bien rica que sale toda en sartén:",
        ingredients: ["Huevos", "Papas", "Cebolla"],
        uncertainIngredients: [],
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
            healthyAlternative: false,
            nutrition: {
              calories: 340,
              carbsGrams: 30,
              proteinGrams: 14,
              glutenFree: true,
              taccNote:
                "Sin TACC (verificá el logo Sin TACC en los productos envasados)",
            },
          },
        ],
      };
    }

    if (confirmTranscript) {
      await delay(750, signal);
      return {
        conversationId: nextConversationId,
        kind: "recipes",
        message: "Bárbaro, con eso te armé esta receta:",
        transcript: null,
        ingredients: ["Fideos", "Ajo", "Limón", "Queso rallado"],
        uncertainIngredients: [],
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
            healthyAlternative: false,
            nutrition: {
              calories: 460,
              carbsGrams: 68,
              proteinGrams: 16,
              glutenFree: false,
              taccNote: "Con TACC (lleva fideos de trigo)",
            },
          },
        ],
      };
    }

    await delay(750, signal);
    onProgress({
      stage: "recipe",
      message: "Escribiendo la receta 2…",
    });
    await delay(750, signal);

    return {
      conversationId: nextConversationId,
      kind: "recipes",
      message: "Con lo que me contaste podés preparar cualquiera de estas dos:",
      ingredients: ["Huevos", "Papas", "Cebolla"],
      uncertainIngredients: [],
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
          healthyAlternative: false,
          nutrition: {
            calories: 420,
            carbsGrams: 38,
            proteinGrams: 16,
            glutenFree: true,
            taccNote:
              "Sin TACC (verificá el logo Sin TACC en los productos envasados)",
          },
        },
        {
          name: "Papas al horno con cebolla dorada y huevo mollet",
          description: "Más liviana, con menos aceite y hecha al horno.",
          timeMinutes: 35,
          difficulty: "media",
          servings: 2,
          usedIngredients: ["3 papas", "1 cebolla grande", "2 huevos"],
          missingIngredients: ["Romero o tomillo"],
          steps: [
            "Cortá las papas en cuñas y la cebolla en gajos, condimentá con un hilo de aceite y sal.",
            "Horneá a 200 °C durante 25 minutos hasta que estén doradas.",
            "Serví con huevos mollet por encima.",
          ],
          healthyAlternative: true,
          nutrition: {
            calories: 320,
            carbsGrams: 34,
            proteinGrams: 12,
            glutenFree: true,
            taccNote: "Sin TACC",
          },
          plateBalance: {
            veggiesAndFiber: true,
            protein: true,
            carbs: true,
            healthyFats: true,
            pairingTip: null,
          },
        },
      ],
    };
  },

  async resetConversation(): Promise<void> {
    return;
  },
};
