"use client";

import { useState } from "react";
import { FileText, Plus, Send, Trash2 } from "lucide-react";
import { type HotelSettings } from "@/lib/ai-service";
import {
  type Conversation,
  fillTemplateVariables,
  type MessageTemplate,
} from "@/lib/modules-config";

interface TemplatesModuleProps {
  templates: MessageTemplate[];
  activeConversation: Conversation;
  hotelSettings: HotelSettings;
  onUpdateTemplates: (
    updater: (prev: MessageTemplate[]) => MessageTemplate[]
  ) => void;
  onUseTemplateInChat: (filledText: string) => void;
}

export function TemplatesModule({
  templates,
  activeConversation,
  hotelSettings,
  onUpdateTemplates,
  onUseTemplateInChat,
}: TemplatesModuleProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<MessageTemplate["category"]>("Atendimento");
  const [body, setBody] = useState("");

  const handleAdd = () => {
    if (!title.trim() || !body.trim()) return;
    onUpdateTemplates((prev) => [
      {
        id: `tpl-${Date.now()}`,
        title: title.trim(),
        category,
        body: body.trim(),
      },
      ...prev,
    ]);
    setTitle("");
    setBody("");
  };

  return (
    <main className="flex flex-1 justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-5xl grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAdd();
          }}
          className="space-y-4 rounded-3xl bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
              <FileText className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Novo Template
              </h2>
              <p className="text-[11px] text-[#8E8D9A]">
                Use no chat com 1 clique
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl bg-[#F7F8FC] p-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                Título
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Política de Cancelamento"
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as MessageTemplate["category"])
                }
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
              >
                <option value="Atendimento">Atendimento</option>
                <option value="Pagamento">Pagamento</option>
                <option value="Confirmação">Confirmação</option>
                <option value="Pós-venda">Pós-venda</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                Mensagem
              </label>
              <textarea
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Olá {{nome}}, sua reserva no {{hotel}}..."
                className="w-full rounded-xl bg-white p-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
              />
            </div>
            <p className="text-[10px] leading-relaxed text-[#8E8D9A]">
              Variáveis: <code>{"{{nome}}"}</code>, <code>{"{{hotel}}"}</code>,{" "}
              <code>{"{{quarto}}"}</code>, <code>{"{{checkin}}"}</code>,{" "}
              <code>{"{{checkout}}"}</code>, <code>{"{{pix}}"}</code>
            </p>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#8B7CFF] py-2.5 text-xs font-semibold text-white hover:bg-[#7A6AF5]"
          >
            <Plus className="size-4" />
            Salvar Template
          </button>
        </form>

        <div className="space-y-3 rounded-3xl bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-sm font-bold text-[#1D1C2B]">
              Templates Salvos ({templates.length})
            </h2>
            <p className="text-xs text-[#8E8D9A]">
              Disponíveis no botão de documento dentro do Chat.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl bg-[#F7F8FC] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#F3F2FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#5749C9]">
                      {tpl.category}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTemplates((prev) =>
                          prev.filter((t) => t.id !== tpl.id)
                        )
                      }
                      className="text-[#9E9DA8] hover:text-rose-500"
                      title="Excluir template"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#1D1C2B]">
                    {tpl.title}
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[11px] leading-relaxed text-[#5B5A68]">
                    {tpl.body}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUseTemplateInChat(
                      fillTemplateVariables(
                        tpl.body,
                        activeConversation,
                        hotelSettings
                      )
                    )
                  }
                  className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-white py-1.5 text-[11px] font-semibold text-[#5749C9] shadow-xs hover:bg-[#1D1C2B] hover:text-white"
                >
                  <Send className="size-3" />
                  Usar no Chat Ativo
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
