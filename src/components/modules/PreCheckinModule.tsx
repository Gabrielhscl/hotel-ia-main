"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Plus,
  Send,
  Trash2,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type HotelSettings } from "@/lib/ai-service";
import {
  type Conversation,
  type PreCheckinRecord,
} from "@/lib/modules-config";

interface PreCheckinModuleProps {
  records: PreCheckinRecord[];
  activeConversation: Conversation;
  hotelSettings: HotelSettings;
  onUpdateRecords: (
    updater: (prev: PreCheckinRecord[]) => PreCheckinRecord[]
  ) => void;
  onSendFormToChat: (text: string) => void;
}

function parseWhatsAppPreCheckin(
  rawText: string,
  fallback: { guestName: string; phone: string; checkIn: string; room: string }
): PreCheckinRecord {
  const getField = (regex: RegExp) => {
    const match = rawText.match(regex);
    return match?.[1]?.trim() ?? "";
  };

  const cpfMatch = rawText.match(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/);
  const emailMatch = rawText.match(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i
  );
  const plateMatch = rawText.match(/\b[A-Z]{3}-?\d[A-Z0-9]\d{2}\b/i);

  return {
    id: `pc-${Date.now()}`,
    guestName: getField(/nome(?:\s+completo)?\s*[:\-]\s*(.+)/i) || fallback.guestName,
    cpf: getField(/cpf\s*[:\-]\s*([^\n]+)/i) || cpfMatch?.[0] || "",
    rg: getField(/rg\s*[:\-]\s*([^\n]+)/i),
    birthDate: getField(/(?:nascimento|data\s+de\s+nasc\.?)\s*[:\-]\s*([^\n]+)/i),
    phone: getField(/(?:telefone|celular|whatsapp)\s*[:\-]\s*([^\n]+)/i) || fallback.phone,
    email: getField(/e-?mail\s*[:\-]\s*([^\n]+)/i) || emailMatch?.[0] || "",
    cityState: getField(/(?:cidade|origem|cidade\/uf)\s*[:\-]\s*([^\n]+)/i),
    carPlate: getField(/placa\s*[:\-]\s*([^\n]+)/i) || plateMatch?.[0]?.toUpperCase() || "",
    arrivalTime: getField(/(?:chegada|hor[áa]rio)\s*[:\-]\s*([^\n]+)/i),
    checkInDate: fallback.checkIn,
    roomType: fallback.room,
    companyName: getField(/empresa\s*[:\-]\s*([^\n]+)/i),
    companions: getField(/acompanhantes?\s*[:\-]\s*([^\n]+)/i) || "Nenhum",
    status: "Preenchido",
  };
}

export function PreCheckinModule({
  records,
  activeConversation,
  hotelSettings,
  onUpdateRecords,
  onSendFormToChat,
}: PreCheckinModuleProps) {
  const [selectedId, setSelectedId] = useState(records[0]?.id ?? "");
  const [rawPaste, setRawPaste] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selected = records.find((r) => r.id === selectedId) ?? records[0];

  const handleCopyValue = async (key: string, value: string) => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSendWhatsAppForm = () => {
    const formText = `📋 *Pré-Check-in Rápido — ${hotelSettings.hotelName}*

Para agilizar sua entrada na recepção, responda esta mensagem preenchendo os dados abaixo:

Nome completo: 
CPF: 
RG: 
Data de nascimento: 
E-mail: 
Cidade/UF: 
Placa do veículo (se houver): 
Empresa (se a trabalho): 
Horário previsto de chegada: 
Acompanhantes (nomes): `;

    onSendFormToChat(formText);
  };

  const handleParsePaste = () => {
    if (!rawPaste.trim()) return;
    const created = parseWhatsAppPreCheckin(rawPaste, {
      guestName: activeConversation.guestName,
      phone: activeConversation.phone,
      checkIn: activeConversation.context.checkIn ?? "A definir",
      room: activeConversation.context.roomType ?? "A definir",
    });
    onUpdateRecords((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setRawPaste("");
  };

  const handleCreateBlank = () => {
    const blank: PreCheckinRecord = {
      id: `pc-${Date.now()}`,
      guestName: activeConversation.guestName,
      cpf: "",
      rg: "",
      birthDate: "",
      phone: activeConversation.phone,
      email: activeConversation.email ?? "",
      cityState: "",
      carPlate: "",
      arrivalTime: "",
      checkInDate: activeConversation.context.checkIn ?? "A definir",
      roomType: activeConversation.context.roomType ?? "A definir",
      companyName: "",
      companions: "",
      status: "Aguardando",
    };
    onUpdateRecords((prev) => [blank, ...prev]);
    setSelectedId(blank.id);
  };

  const updateSelected = (
    field: keyof PreCheckinRecord,
    value: string
  ) => {
    if (!selected) return;
    onUpdateRecords((prev) =>
      prev.map((r) => (r.id === selected.id ? { ...r, [field]: value } : r))
    );
  };

  const handleCopyFullForTotvs = async () => {
    if (!selected) return;
    const summary = `FICHA PRÉ-CHECK-IN (TOTVS HOTELARIA)
Hóspede: ${selected.guestName}
CPF: ${selected.cpf}
RG: ${selected.rg}
Nascimento: ${selected.birthDate}
Telefone: ${selected.phone}
E-mail: ${selected.email}
Cidade/UF: ${selected.cityState}
Empresa: ${selected.companyName || "Particular"}
Placa: ${selected.carPlate || "Não informado"}
Check-in: ${selected.checkInDate} (${selected.arrivalTime || "Horário padrão"})
Quarto: ${selected.roomType}
Acompanhantes: ${selected.companions || "Nenhum"}`;
    await handleCopyValue("full", summary);
  };

  return (
    <main className="flex flex-1 justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        {/* Coluna Esquerda: Enviar Ficha + Colar Resposta + Lista */}
        <div className="space-y-4">
          <div className="space-y-3 rounded-3xl bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
                <ClipboardList className="size-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#1D1C2B]">
                  Coleta via WhatsApp (Local)
                </h2>
                <p className="text-[11px] text-[#8E8D9A]">
                  Sem link externo • Pronto para o TOTVS
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSendWhatsAppForm}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#8B7CFF] py-2.5 text-xs font-semibold text-white hover:bg-[#7A6AF5]"
            >
              <Send className="size-3.5" />
              Enviar Ficha no Chat Ativo
            </button>

            <div className="space-y-2 rounded-2xl bg-[#F7F8FC] p-3.5">
              <label className="block text-[11px] font-semibold text-[#5B5A68]">
                Colar resposta do hóspede (extração automática)
              </label>
              <textarea
                rows={4}
                value={rawPaste}
                onChange={(e) => setRawPaste(e.target.value)}
                placeholder={
                  "Cole aqui a resposta do WhatsApp:\nNome: João da Silva\nCPF: 123.456.789-00\nPlaca: ABC-1D23..."
                }
                className="w-full rounded-xl bg-white p-2.5 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={!rawPaste.trim()}
                  onClick={handleParsePaste}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1D1C2B] py-2 text-[11px] font-semibold text-white hover:bg-[#2E2C42] disabled:opacity-40"
                >
                  <Wand2 className="size-3.5" />
                  Extrair Dados
                </button>
                <button
                  type="button"
                  onClick={handleCreateBlank}
                  className="inline-flex items-center justify-center gap-1 rounded-full bg-white px-3 py-2 text-[11px] font-semibold text-[#1D1C2B] shadow-xs"
                >
                  <Plus className="size-3.5" />
                  Manual
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-3xl bg-white p-5 shadow-xs">
            <h3 className="text-xs font-bold uppercase text-[#8E8D9A]">
              Fichas ({records.length})
            </h3>
            <div className="space-y-1.5">
              {records.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedId(rec.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-2xl p-3 text-left transition-colors",
                    selected?.id === rec.id
                      ? "bg-[#F3F2FF]"
                      : "bg-[#F7F8FC] hover:bg-[#F2F1FF]"
                  )}
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-bold text-[#1D1C2B]">
                      {rec.guestName}
                    </p>
                    <p className="truncate text-[10px] text-[#8E8D9A]">
                      Check-in: {rec.checkInDate} • {rec.cpf || "Sem CPF"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      rec.status === "Lançado no TOTVS"
                        ? "bg-emerald-100 text-emerald-700"
                        : rec.status === "Preenchido"
                          ? "bg-sky-100 text-sky-700"
                          : "bg-amber-100 text-amber-700"
                    )}
                  >
                    {rec.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna Direita: Ficha Estruturada com Cópia Rápida para TOTVS */}
        <div className="rounded-3xl bg-white p-6 shadow-xs">
          {!selected ? (
            <p className="py-12 text-center text-xs text-[#8E8D9A]">
              Selecione ou crie uma ficha de pré-check-in.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F1F6] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#1D1C2B]">
                    {selected.guestName || "Nova Ficha FNRH"}
                  </h2>
                  <p className="text-xs text-[#8E8D9A]">
                    Clique no ícone de cópia em qualquer campo para colar direto
                    no TOTVS Hotelaria.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyFullForTotvs()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F2FF] px-3.5 py-1.5 text-xs font-semibold text-[#5749C9] hover:bg-[#E6E3FF]"
                  >
                    {copiedKey === "full" ? (
                      <Check className="size-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    {copiedKey === "full" ? "Ficha Copiada!" : "Copiar Tudo"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateSelected(
                        "status",
                        selected.status === "Lançado no TOTVS"
                          ? "Preenchido"
                          : "Lançado no TOTVS"
                      )
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white",
                      selected.status === "Lançado no TOTVS"
                        ? "bg-emerald-600"
                        : "bg-[#1D1C2B] hover:bg-[#2E2C42]"
                    )}
                  >
                    <CheckCircle2 className="size-3.5" />
                    {selected.status === "Lançado no TOTVS"
                      ? "Lançado no TOTVS"
                      : "Marcar Lançado no TOTVS"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateRecords((prev) =>
                        prev.filter((r) => r.id !== selected.id)
                      )
                    }
                    className="flex size-8 items-center justify-center rounded-full bg-rose-50 text-rose-500 hover:bg-rose-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    { key: "guestName", label: "Nome Completo" },
                    { key: "cpf", label: "CPF" },
                    { key: "rg", label: "RG / Órgão" },
                    { key: "birthDate", label: "Data de Nascimento" },
                    { key: "phone", label: "Telefone / WhatsApp" },
                    { key: "email", label: "E-mail" },
                    { key: "cityState", label: "Cidade / UF" },
                    { key: "carPlate", label: "Placa do Veículo" },
                    { key: "companyName", label: "Empresa (se a trabalho)" },
                    { key: "arrivalTime", label: "Previsão de Chegada" },
                    { key: "checkInDate", label: "Data Check-in" },
                    { key: "roomType", label: "Categoria do Quarto" },
                  ] as const
                ).map((field) => (
                  <div
                    key={field.key}
                    className="rounded-2xl bg-[#F7F8FC] p-3"
                  >
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#8E8D9A]">
                      {field.label}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={selected[field.key]}
                        onChange={(e) =>
                          updateSelected(field.key, e.target.value)
                        }
                        className="h-8 flex-1 rounded-xl bg-white px-2.5 text-xs font-medium text-[#1D1C2B] outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyValue(field.key, selected[field.key])
                        }
                        title={`Copiar ${field.label}`}
                        className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#5B5A68] shadow-2xs hover:text-[#5749C9]"
                      >
                        {copiedKey === field.key ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#F7F8FC] p-3">
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#8E8D9A]">
                  Acompanhantes
                </label>
                <input
                  type="text"
                  value={selected.companions}
                  onChange={(e) => updateSelected("companions", e.target.value)}
                  className="h-8 w-full rounded-xl bg-white px-2.5 text-xs font-medium text-[#1D1C2B] outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
