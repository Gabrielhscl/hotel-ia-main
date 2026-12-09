import { NextResponse } from "next/server";
import {
  type AIProvider,
  generateAIReply,
  type MessageSender,
} from "@/lib/ai-service";

interface ChatRequestBody {
  provider: AIProvider;
  systemPrompt: string;
  history: Array<{ sender: MessageSender; text: string }>;
  geminiApiKey?: string;
  geminiModel?: string;
  ollamaUrl?: string;
  ollamaModel?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequestBody;

    if (!Array.isArray(body.history) || body.history.length === 0) {
      return NextResponse.json(
        { error: "Histórico de mensagens vazio." },
        { status: 400 }
      );
    }

    const result = await generateAIReply(
      {
        provider: body.provider,
        systemPrompt: body.systemPrompt,
        geminiApiKey: body.geminiApiKey,
        geminiModel: body.geminiModel || "gemini-2.5-flash",
        ollamaUrl: body.ollamaUrl || "http://localhost:11434/api/chat",
        ollamaModel: body.ollamaModel || "llama3.2",
      },
      body.history
    );

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno ao chamar a IA.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
