"use client";

import { CheckCircle2, Cpu, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { type AIProvider, DEFAULT_HOTEL_PROMPT } from "@/lib/ai-service";

interface TrainingModuleProps {
  provider: AIProvider;
  geminiApiKey: string;
  geminiModel: string;
  ollamaUrl: string;
  ollamaModel: string;
  hotelPrompt: string;
  onChangeProvider: (p: AIProvider) => void;
  onChangeGeminiApiKey: (v: string) => void;
  onChangeGeminiModel: (v: string) => void;
  onChangeOllamaUrl: (v: string) => void;
  onChangeOllamaModel: (v: string) => void;
  onChangeHotelPrompt: (v: string) => void;
}

export function TrainingModule({
  provider,
  geminiApiKey,
  geminiModel,
  ollamaUrl,
  ollamaModel,
  hotelPrompt,
  onChangeProvider,
  onChangeGeminiApiKey,
  onChangeGeminiModel,
  onChangeOllamaUrl,
  onChangeOllamaModel,
  onChangeHotelPrompt,
}: TrainingModuleProps) {
  return (
    <main className="flex flex-1 justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-5xl grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4 rounded-3xl bg-white p-6 shadow-xs">
          <h2 className="text-sm font-bold text-[#1D1C2B]">
            Motor de Inteligência Artificial
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "simulator", label: "Simulador", icon: CheckCircle2 },
                { id: "gemini", label: "Gemini", icon: Sparkles },
                { id: "ollama", label: "IA Local", icon: Cpu },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeProvider(item.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-semibold transition-all",
                    provider === item.id
                      ? "bg-[#8B7CFF] text-white shadow-sm"
                      : "bg-[#F5F6FA] text-[#5B5A68] hover:bg-[#ECECF5]"
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {provider === "gemini" && (
            <div className="space-y-3 rounded-2xl bg-[#F7F8FC] p-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                  Gemini API Key (ou GEMINI_API_KEY no .env.local)
                </label>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => onChangeGeminiApiKey(e.target.value)}
                  placeholder="AIza..."
                  className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                  Modelo Gemini
                </label>
                <input
                  type="text"
                  value={geminiModel}
                  onChange={(e) => onChangeGeminiModel(e.target.value)}
                  className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
                />
              </div>
            </div>
          )}

          {provider === "ollama" && (
            <div className="space-y-3 rounded-2xl bg-[#F7F8FC] p-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                  Endpoint Ollama
                </label>
                <input
                  type="text"
                  value={ollamaUrl}
                  onChange={(e) => onChangeOllamaUrl(e.target.value)}
                  className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                  Modelo Local (llama3.2, qwen2.5...)
                </label>
                <input
                  type="text"
                  value={ollamaModel}
                  onChange={(e) => onChangeOllamaModel(e.target.value)}
                  className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
                />
              </div>
            </div>
          )}

          {provider === "simulator" && (
            <p className="rounded-2xl bg-[#F7F8FC] p-4 text-xs leading-relaxed text-[#5B5A68]">
              O Simulador Local usa os preços cadastrados em{" "}
              <strong>Quartos</strong> para testar o fluxo individual e de
              grupos antes de ligar o Gemini ou Ollama.
            </p>
          )}
        </div>

        <div className="flex flex-col rounded-3xl bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Personalidade &amp; Instruções da IA
              </h2>
              <p className="text-xs text-[#8E8D9A]">
                Os quartos, diárias e chave Pix da aba Quartos são anexados
                automaticamente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeHotelPrompt(DEFAULT_HOTEL_PROMPT)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6FA] px-3 py-1.5 text-xs font-semibold text-[#5B5A68] hover:text-[#1D1C2B]"
            >
              <RotateCcw className="size-3.5" />
              Restaurar padrão
            </button>
          </div>

          <textarea
            value={hotelPrompt}
            onChange={(e) => onChangeHotelPrompt(e.target.value)}
            className="min-h-[260px] flex-1 rounded-2xl bg-[#F7F8FC] p-4 text-xs leading-relaxed text-[#1D1C2B] outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
          />
        </div>
      </div>
    </main>
  );
}
