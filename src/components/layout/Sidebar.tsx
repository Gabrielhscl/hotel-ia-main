"use client";

import {
  BedDouble,
  Bot,
  Briefcase,
  Calendar,
  ClipboardCheck,
  FileText,
  Handshake,
  Kanban,
  LayoutDashboard,
  MessageSquare,
  QrCode,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type AIProvider } from "@/lib/ai-service";
import { type EnabledModulesMap, type ModuleId } from "@/lib/modules-config";

interface SidebarProps {
  activeTab: ModuleId;
  enabledModules: EnabledModulesMap;
  provider: AIProvider;
  geminiModel: string;
  ollamaModel: string;
  hotelName: string;
  logoUrl?: string;
  brandColor?: string;
  whatsappStatus: "disconnected" | "qr_ready" | "connected";
  counts: {
    conversations: number;
    groups: number;
    waitingPix: number;
    precheckins: number;
  };
  onSelectTab: (tab: ModuleId) => void;
}

interface NavItem {
  id: ModuleId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  statusDot?: "connected" | "qr_ready" | "disconnected";
}

export function Sidebar({
  activeTab,
  enabledModules,
  provider,
  geminiModel,
  ollamaModel,
  hotelName,
  logoUrl,
  brandColor = "#8B7CFF",
  whatsappStatus,
  counts,
  onSelectTab,
}: SidebarProps) {
  const sections: Array<{ title: string; items: NavItem[] }> = [
    {
      title: "Visão Geral",
      items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Reservas & Recepção",
      items: [
        {
          id: "chat",
          label: "Chat IA",
          icon: MessageSquare,
          badge: String(counts.conversations),
        },
        {
          id: "kanban",
          label: "Kanban",
          icon: Kanban,
          badge: counts.waitingPix > 0 ? `${counts.waitingPix} PIX` : undefined,
        },
        {
          id: "precheckin",
          label: "Pré-Check-in",
          icon: ClipboardCheck,
          badge: counts.precheckins > 0 ? String(counts.precheckins) : undefined,
        },
        { id: "occupancy", label: "Ocupação", icon: Calendar },
        {
          id: "groups",
          label: "Grupos",
          icon: Users,
          badge: String(counts.groups),
        },
      ],
    },
    {
      title: "Clientes & Parcerias",
      items: [
        { id: "clients", label: "Clientes & Empresas", icon: Briefcase },
        { id: "partners", label: "Convênios & Comissões", icon: Handshake },
      ],
    },
    {
      title: "Gestão do Hotel",
      items: [
        { id: "rooms", label: "Quartos & Tarifas", icon: BedDouble },
        { id: "templates", label: "Templates", icon: FileText },
      ],
    },
    {
      title: "Integrações",
      items: [
        {
          id: "whatsapp",
          label: "WhatsApp QR",
          icon: QrCode,
          statusDot: whatsappStatus,
        },
        { id: "training", label: "Motor de IA", icon: SlidersHorizontal },
      ],
    },
  ];

  const providerTitle =
    provider === "gemini"
      ? "Gemini API"
      : provider === "ollama"
        ? "IA Local"
        : "Simulador";

  return (
    <aside className="hidden w-[236px] shrink-0 flex-col justify-between bg-[#1D1C2B] p-4 text-white md:flex">
      <div className="flex min-h-0 flex-1 flex-col space-y-5 overflow-y-auto pr-0.5">
        <div className="flex items-center gap-2.5 px-2 pt-1">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={hotelName}
              className="size-8 rounded-xl bg-white object-cover p-0.5"
            />
          ) : (
            <div
              className="flex size-8 items-center justify-center rounded-xl shadow-md"
              style={{ backgroundColor: brandColor }}
            >
              <Bot className="size-4 text-white" />
            </div>
          )}
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold leading-none tracking-tight">
              {hotelName}
            </span>
            <span className="text-[10px] text-white/45">HotelAI Manager</span>
          </div>
        </div>

        <nav className="space-y-4">
          {sections.map((section) => {
            const visibleItems = section.items.filter(
              (item) => enabledModules[item.id]
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title} className="space-y-1">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-white/35">
                  {section.title}
                </p>

                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={cn(
                        "group relative flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-white/60 hover:bg-white/5 hover:text-white/90"
                      )}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className="size-4 shrink-0"
                          style={{
                            color: isActive
                              ? brandColor
                              : "rgba(255,255,255,0.45)",
                          }}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>

                      {item.badge && (
                        <span className="shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/80">
                          {item.badge}
                        </span>
                      )}

                      {item.statusDot && (
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            item.statusDot === "connected"
                              ? "bg-emerald-400"
                              : item.statusDot === "qr_ready"
                                ? "bg-amber-400"
                                : "bg-white/25"
                          )}
                        />
                      )}

                      {isActive && (
                        <span
                          className="absolute right-0 top-2 bottom-2 w-1 rounded-l-full"
                          style={{ backgroundColor: brandColor }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div
        className="mt-4 rounded-2xl p-3.5 shadow-lg"
        style={{
          background: `linear-gradient(135deg, ${brandColor}, #4F42B8)`,
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex size-7 items-center justify-center rounded-lg bg-white/20">
            <Sparkles className="size-3.5 text-white" />
          </div>
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide">
            Motor Ativo
          </span>
        </div>
        <p className="mt-2.5 text-sm font-bold leading-tight">{providerTitle}</p>
        <p className="mt-0.5 truncate text-[11px] text-white/80">
          {provider === "gemini"
            ? geminiModel
            : provider === "ollama"
              ? ollamaModel
              : "Modo demonstração"}
        </p>
        <button
          type="button"
          onClick={() => onSelectTab("training")}
          className="mt-3 w-full rounded-full bg-[#1D1C2B] py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#2B2940]"
        >
          Trocar / Treinar IA
        </button>
      </div>
    </aside>
  );
}
