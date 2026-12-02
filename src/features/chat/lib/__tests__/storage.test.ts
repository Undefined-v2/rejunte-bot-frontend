import { beforeEach, describe, expect, it } from "vitest";
import { loadConversationsStorage } from "../storage";

beforeEach(() => {
  window.localStorage.clear();
});

describe("storage migration", () => {
  it("migra conversaciones v2 con detectedIngredients y sin kind al formato nuevo", () => {
    window.localStorage.setItem(
      "rejunte_chat_sessions_v2",
      JSON.stringify({
        activeSessionId: "s-1",
        sessions: [
          {
            id: "s-1",
            conversationId: "uuid-old",
            title: "Tortilla",
            updatedAt: 1700000000000,
            messages: [
              {
                id: "m-1",
                role: "assistant",
                response: {
                  conversationId: "uuid-old",
                  message: "Acá tenés una receta",
                  detectedIngredients: ["huevos", "papas"],
                  recipes: [
                    {
                      name: "Tortilla",
                      description: null,
                      timeMinutes: 20,
                      difficulty: "fácil",
                      servings: 2,
                      usedIngredients: ["huevos"],
                      missingIngredients: [],
                      steps: ["Cocinar"],
                    },
                  ],
                },
              },
              {
                id: "m-2",
                role: "assistant",
                response: {
                  conversationId: "uuid-old",
                  message: "Mandame una foto",
                  detectedIngredients: [],
                  recipes: [],
                },
              },
            ],
          },
        ],
      })
    );

    const loaded = loadConversationsStorage();
    expect(loaded.activeConversationId).toBe("s-1");
    expect(loaded.conversations).toHaveLength(1);

    const firstMsg = loaded.conversations[0].messages[0];
    const secondMsg = loaded.conversations[0].messages[1];
    expect(firstMsg.role).toBe("assistant");
    expect(secondMsg.role).toBe("assistant");

    if (firstMsg.role === "assistant") {
      expect(firstMsg.response.kind).toBe("recipes");
      expect(firstMsg.response.ingredients).toEqual(["huevos", "papas"]);
      expect(firstMsg.response.uncertainIngredients).toEqual([]);
      expect(firstMsg.response.recipes[0].healthyAlternative).toBe(false);
    }

    if (secondMsg.role === "assistant") {
      expect(secondMsg.response.kind).toBe("guide");
      expect(secondMsg.response.ingredients).toEqual([]);
    }
  });
});
