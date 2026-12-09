"use client";

import { Plus, QrCode, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type EnabledModulesMap,
  getInitials,
  type ModuleId,
} from "@/lib/modules-config";

export type ChatFilter =
  | "all"
  | "ai"
  | "human"
  | "groups"
  | "whatsapp"
  | "payment"
  | "confirmed";

interface TopbarProps {
  activeTab: ModuleId;
  chatFilter: ChatFilter;
  hotelName: string;
  logoUrl?: string;
  brandColor?: string;
  enabledModules: EnabledModulesMap;
  whatsappStatus: "disconnected" | "qr_ready" | "connected";
  filterCounts: Record<ChatFilter, number>;
  onChangeChatFilter: (filter: ChatFilter) => void;
  onSelectTab: (tab: ModuleId) => void;
  onCreateConversation: () => void;
}

const MODULE_META: Record<ModuleId, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard & Plantão",
    subtitle: "Indicadores, ações urgentes, planos e passagem de turno",
  },
  chat: {
    title: "Atendimento",
    subtitle: "Conversas em tempo real com IA e modo copiloto",
  },
  kanban: {
    title: "Kanban & Tags",
    subtitle: "Arraste os hóspedes entre as etapas ou registre perdas",
  },
  precheckin: {
    title: "Pré-Check-in (TOTVS Hotelaria)",
    subtitle: "Colete dados no WhatsApp e copie com 1 clique para o TOTVS",
  },
  occupancy: {
    title: "Mapa de Ocupação",
    subtitle: "Disponibilidade por data e categoria para evitar overbooking",
  },
  groups: {
    title: "Reservas de Grupos",
    subtitle: "Cotação multi-quartos, desconto em R$ e Rooming List",
  },
  clients: {
    title: "Clientes & Empresas",
    subtitle: "Base de hóspedes a trabalho e lazer associados às empresas",
  },
  partners: {
    title: "Convênios Corporativos & Comissões",
    subtitle: "Acordos com empresas, agências e controle de comissões",
  },
  rooms: {
    title: "Quartos, Fotos & Tarifas",
    subtitle: "Categorias, tarifas, cama extra e White-Label do hotel",
  },
  templates: {
    title: "Templates Rápidos",
    subtitle: "Mensagens prontas com preenchimento automático",
  },
  whatsapp: {
    title: "Conexão WhatsApp",
    subtitle: "Pareamento via QR Code com Evolution API",
  },
  training: {
    title: "Motor & Treinamento IA",
    subtitle: "Escolha entre Simulador, Gemini API ou IA Local (Ollama)",
  },
};

export function Topbar({
  activeTab,
  chatFilter,
  hotelName,
  logoUrl,
  brandColor = "#8B7CFF",
  enabledModules,
  whatsappStatus,
  filterCounts,
  onChangeChatFilter,
  onSelectTab,
  onCreateConversation,
}: TopbarProps) {
  const meta = MODULE_META[activeTab];

  const allChatFilters: Array<{
    id: ChatFilter;
    label: string;
    visible: boolean;
  }> = [
    { id: "all", label: "Todas", visible: true },
    { id: "ai", label: "IA Auto", visible: true },
    { id: "human", label: "Copiloto", visible: true },
    { id: "groups", label: "Grupos", visible: enabledModules.groups },
    { id: "payment", label: "Aguardando Pix", visible: true },
    { id: "confirmed", label: "Confirmadas", visible: true },
  ];

  const chatFilters = allChatFilters.filter((f) => f.visible);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-6">
      <div className="flex min-w-0 items-center gap-3 overflow-x-auto">
        {activeTab === "chat" ? (
          <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-xs">
            {chatFilters.map((f) => {
              const isActive = chatFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangeChatFilter(f.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                    isActive
                      ? "bg-[#1D1C2B] text-white shadow-xs"
                      : "text-[#6E6D7A] hover:text-[#1D1C2B]"
                  )}
                >
                  <span>{f.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[10px]",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#F5F6FA] text-[#8E8D9A]"
                    )}
                  >
                    {filterCounts[f.id]}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold leading-tight text-[#1D1C2B]">
              {meta.title}
            </h1>
            <p className="truncate text-xs text-[#8E8D9A]">{meta.subtitle}</p>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {enabledModules.whatsapp && (
          <button
            type="button"
            onClick={() => onSelectTab("whatsapp")}
            className="hidden items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1D1C2B] shadow-xs transition-colors hover:bg-[#F3F2FF] sm:inline-flex"
          >
            <QrCode className="size-3.5" style={{ color: brandColor }} />
            <span>
              {whatsappStatus === "connected"
                ? "WhatsApp Online"
                : whatsappStatus === "qr_ready"
                  ? "Ler QR Code"
                  : "WhatsApp Offline"}
            </span>
            <span
              className={cn(
                "size-2 rounded-full",
                whatsappStatus === "connected"
                  ? "bg-emerald-500"
                  : whatsappStatus === "qr_ready"
                    ? "bg-amber-400"
                    : "bg-zinc-300"
              )}
            />
          </button>
        )}

        <button
          type="button"
          onClick={onCreateConversation}
          style={{ backgroundColor: brandColor }}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
        >
          <Plus className="size-3.5" />
          <span className="hidden sm:inline">Novo Lead</span>
        </button>

        <div className="hidden items-center gap-2 rounded-full bg-white py-1 pl-1.5 pr-3.5 shadow-xs lg:flex">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={hotelName}
              className="size-7 rounded-full object-cover"
            />
          ) : (
            <div
              className="flex size-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ backgroundColor: brandColor }}
            >
              {getInitials(hotelName)}
            </div>
          )}
          <span className="max-w-[130px] truncate text-xs font-semibold text-[#1D1C2B]">
            {hotelName}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab("training")}
          title="Configurações da IA"
          className="flex size-9 items-center justify-center rounded-full bg-white text-[#6E6D7A] shadow-xs hover:text-[#1D1C2B]"
        >
          <Settings className="size-4" />
        </button>
      </div>
    </header>
  );
}
