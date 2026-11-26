import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// Ollama Cloud (OpenAI-compatible endpoint) on the user's Ollama Pro subscription.
const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: process.env.OLLAMA_BASE_URL ?? "https://ollama.com/v1",
  apiKey: process.env.OLLAMA_API_KEY,
  supportsStructuredOutputs: true,
});

export const MODEL_ID = process.env.DASHBOARD_MODEL ?? "deepseek-v4.1-flash";
export const dashboardModel = ollama.chatModel(MODEL_ID);
