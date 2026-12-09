import {
  type AIConfig,
  type ChatMessage,
  DEFAULT_HOTEL_PROMPT,
  type ReservationContext,
} from "./ai-service";

export interface EvolutionConfig {
  baseUrl: string;
  apiKey: string;
  instanceName: string;
}

export interface StoredConversation {
  id: string;
  remoteJid?: string;
  guestName: string;
  phone: string;
  aiEnabled: boolean;
  suggestedReply?: string;
  context: ReservationContext;
  messages: ChatMessage[];
}

interface HotelStore {
  evolution: EvolutionConfig;
  aiConfig: AIConfig;
  conversations: StoredConversation[];
}

const globalForStore = globalThis as unknown as {
  __hotelAiStore?: HotelStore;
};

function createInitialStore(): HotelStore {
  return {
    evolution: {
      baseUrl: process.env.EVOLUTION_API_URL || "http://localhost:8080",
      apiKey: process.env.EVOLUTION_API_KEY || "",
      instanceName: process.env.EVOLUTION_INSTANCE_NAME || "hotel-recepcao",
    },
    aiConfig: {
      provider: process.env.GEMINI_API_KEY ? "gemini" : "simulator",
      systemPrompt: DEFAULT_HOTEL_PROMPT,
      geminiApiKey: process.env.GEMINI_API_KEY || "",
      geminiModel: "gemini-2.5-flash",
      ollamaUrl: process.env.OLLAMA_URL || "http://localhost:11434/api/chat",
      ollamaModel: process.env.OLLAMA_MODEL || "llama3.2",
    },
    conversations: [],
  };
}

export function getHotelStore(): HotelStore {
  if (!globalForStore.__hotelAiStore) {
    globalForStore.__hotelAiStore = createInitialStore();
  }
  return globalForStore.__hotelAiStore;
}

export async function sendEvolutionTextMessage(
  evolution: EvolutionConfig,
  numberOrJid: string,
  text: string
): Promise<void> {
  const baseUrl = evolution.baseUrl.replace(/\/+$/, "");
  const number = numberOrJid.replace(/@s\.whatsapp\.net$/i, "");

  const res = await fetch(
    `${baseUrl}/message/sendText/${encodeURIComponent(evolution.instanceName)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: evolution.apiKey,
      },
      body: JSON.stringify({
        number,
        text,
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Falha ao enviar mensagem pelo WhatsApp (${res.status}): ${errText.slice(0, 140)}`
    );
  }
}
