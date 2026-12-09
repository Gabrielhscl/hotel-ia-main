"use client";

import { useEffect, useMemo, useState } from "react";
import {
  type AIProvider,
  buildSystemPromptFromSettings,
  type ChatMessage,
  DEFAULT_HOTEL_PROMPT,
  DEFAULT_HOTEL_SETTINGS,
  extractContextFromText,
  generateSimulatedReply,
  getNowTime,
  type GroupReservation,
  type HotelSettings,
  type KanbanStage,
  type ReservationContext,
} from "@/lib/ai-service";
import {
  type CommissionEntry,
  type CompanyPartner,
  type Conversation,
  DEFAULT_ENABLED_MODULES,
  DEFAULT_SHIFT_NOTES,
  DEFAULT_TEMPLATES,
  downloadFile,
  type EnabledModulesMap,
  escapeCsvCell,
  fillTemplateVariables,
  type GuestProfile,
  INITIAL_COMMISSIONS,
  INITIAL_COMPANIES,
  INITIAL_CONVERSATIONS,
  INITIAL_GROUPS,
  INITIAL_GUESTS,
  INITIAL_PRECHECKINS,
  type MessageTemplate,
  type ModuleId,
  type OccupancyMap,
  type PreCheckinRecord,
  type ShiftNote,
} from "@/lib/modules-config";
import { Sidebar } from "@/components/layout/Sidebar";
import { type ChatFilter, Topbar } from "@/components/layout/Topbar";
import { DashboardModule } from "@/components/modules/DashboardModule";
import { ChatModule } from "@/components/modules/ChatModule";
import { KanbanModule } from "@/components/modules/KanbanModule";
import { OccupancyModule } from "@/components/modules/OccupancyModule";
import { GroupsModule } from "@/components/modules/GroupsModule";
import { PreCheckinModule } from "@/components/modules/PreCheckinModule";
import { ClientsModule } from "@/components/modules/ClientsModule";
import { PartnersModule } from "@/components/modules/PartnersModule";
import { RoomsModule } from "@/components/modules/RoomsModule";
import { TemplatesModule } from "@/components/modules/TemplatesModule";
import {
  WhatsAppModule,
  type WhatsAppProvider,
} from "@/components/modules/WhatsAppModule";
import { TrainingModule } from "@/components/modules/TrainingModule";

type WhatsAppStatus = "disconnected" | "qr_ready" | "connected";

const STORAGE_KEY = "hotel-ai-manager-modular-v3";

export default function Home() {
  const [hydrated, setHydrated] = useState(false);
  const [enabledModules, setEnabledModules] = useState<EnabledModulesMap>(
    DEFAULT_ENABLED_MODULES
  );
  const [activeTab, setActiveTab] = useState<ModuleId>("chat");
  const [chatFilter, setChatFilter] = useState<ChatFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [conversations, setConversations] =
    useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [activeId, setActiveId] = useState<string>(INITIAL_CONVERSATIONS[0].id);
  const [hotelSettings, setHotelSettings] = useState<HotelSettings>(
    DEFAULT_HOTEL_SETTINGS
  );
  const [templates, setTemplates] =
    useState<MessageTemplate[]>(DEFAULT_TEMPLATES);
  const [groups, setGroups] = useState<GroupReservation[]>(INITIAL_GROUPS);
  const [activeGroupId, setActiveGroupId] = useState<string>(
    INITIAL_GROUPS[0].id
  );
  const [occupancy, setOccupancy] = useState<OccupancyMap>({});
  const [preCheckins, setPreCheckins] =
    useState<PreCheckinRecord[]>(INITIAL_PRECHECKINS);
  const [guests, setGuests] = useState<GuestProfile[]>(INITIAL_GUESTS);
  const [companies, setCompanies] =
    useState<CompanyPartner[]>(INITIAL_COMPANIES);
  const [commissions, setCommissions] =
    useState<CommissionEntry[]>(INITIAL_COMMISSIONS);
  const [shiftNotes, setShiftNotes] =
    useState<ShiftNote[]>(DEFAULT_SHIFT_NOTES);

  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  // IA
  const [provider, setProvider] = useState<AIProvider>("simulator");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [ollamaUrl, setOllamaUrl] = useState("http://localhost:11434/api/chat");
  const [ollamaModel, setOllamaModel] = useState("llama3.2");
  const [hotelPrompt, setHotelPrompt] = useState(DEFAULT_HOTEL_PROMPT);

  // WhatsApp (WAHA + Evolution)
  const [waProvider, setWaProvider] = useState<WhatsAppProvider>("waha");
  const [whatsappStatus, setWhatsappStatus] =
    useState<WhatsAppStatus>("disconnected");
  const [evolutionUrl, setEvolutionUrl] = useState("http://127.0.0.1:3001");
  const [evolutionApiKey, setEvolutionApiKey] = useState("hotelai123");
  const [instanceName, setInstanceName] = useState("default");
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
  const [waLoading, setWaLoading] = useState(false);
  const [waError, setWaError] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState(
    "http://localhost:3000/api/whatsapp/webhook"
  );

  useEffect(() => {
    setWebhookUrl(`${window.location.origin}/api/whatsapp/webhook`);
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.enabledModules) {
          setEnabledModules({
            ...DEFAULT_ENABLED_MODULES,
            ...parsed.enabledModules,
          });
        }
        if (parsed.conversations?.length) {
          setConversations(parsed.conversations);
          setActiveId(parsed.conversations[0].id);
        }
        if (parsed.hotelSettings) {
          setHotelSettings({
            ...DEFAULT_HOTEL_SETTINGS,
            ...parsed.hotelSettings,
          });
        }
        if (parsed.templates?.length) setTemplates(parsed.templates);
        if (parsed.groups?.length) {
          setGroups(parsed.groups);
          setActiveGroupId(parsed.groups[0].id);
        }
        if (parsed.occupancy) setOccupancy(parsed.occupancy);
        if (parsed.preCheckins) setPreCheckins(parsed.preCheckins);
        if (parsed.guests) setGuests(parsed.guests);
        if (parsed.companies) setCompanies(parsed.companies);
        if (parsed.commissions) setCommissions(parsed.commissions);
        if (parsed.shiftNotes) setShiftNotes(parsed.shiftNotes);
        if (parsed.hotelPrompt) setHotelPrompt(parsed.hotelPrompt);
        if (parsed.provider) setProvider(parsed.provider);
      }
    } catch {
      // Ignora erro de leitura
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          enabledModules,
          conversations,
          hotelSettings,
          templates,
          groups,
          occupancy,
          preCheckins,
          guests,
          companies,
          commissions,
          shiftNotes,
          hotelPrompt,
          provider,
        })
      );
    } catch {
      // Ignora limite de quota
    }
  }, [
    hydrated,
    enabledModules,
    conversations,
    hotelSettings,
    templates,
    groups,
    occupancy,
    preCheckins,
    guests,
    companies,
    commissions,
    shiftNotes,
    hotelPrompt,
    provider,
  ]);

  const compiledSystemPrompt = useMemo(
    () => buildSystemPromptFromSettings(hotelSettings, hotelPrompt),
    [hotelSettings, hotelPrompt]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save-config",
          waProvider,
          baseUrl: evolutionUrl,
          apiKey: evolutionApiKey,
          instanceName,
          aiConfig: {
            provider,
            systemPrompt: compiledSystemPrompt,
            geminiApiKey: geminiApiKey || undefined,
            geminiModel,
            ollamaUrl,
            ollamaModel,
          },
        }),
      }).catch(() => null);
    }, 400);
    return () => clearTimeout(timer);
  }, [
    waProvider,
    provider,
    compiledSystemPrompt,
    geminiApiKey,
    geminiModel,
    ollamaUrl,
    ollamaModel,
    evolutionUrl,
    evolutionApiKey,
    instanceName,
  ]);

  useEffect(() => {
    if (whatsappStatus === "disconnected") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/whatsapp", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          connectionState: "open" | "connecting" | "close";
          conversations: Array<Omit<Conversation, "createdAt" | "notes">>;
        };
        if (data.connectionState === "open") {
          setWhatsappStatus("connected");
          setQrCodeBase64(null);
        }
        if (data.conversations.length > 0) {
          setConversations((prev) => {
            const localOnly = prev.filter((c) => !c.remoteJid);
            const mergedWa: Conversation[] = data.conversations.map((wa) => {
              const existing = prev.find((p) => p.id === wa.id);
              return {
                ...wa,
                createdAt: existing?.createdAt ?? `Hoje • ${getNowTime()}`,
                notes: existing?.notes ?? [],
              };
            });
            return [...mergedWa, ...localOnly];
          });
        }
      } catch {
        // Ignora erro temporário
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [whatsappStatus]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  const filterCounts = useMemo<Record<ChatFilter, number>>(
    () => ({
      all: conversations.filter((c) => !c.lostReason).length,
      ai: conversations.filter((c) => !c.lostReason && c.aiEnabled).length,
      human: conversations.filter((c) => !c.lostReason && !c.aiEnabled).length,
      groups: conversations.filter(
        (c) => !c.lostReason && c.context.tags.includes("Grupo")
      ).length,
      whatsapp: conversations.filter(
        (c) => !c.lostReason && Boolean(c.remoteJid)
      ).length,
      payment: conversations.filter(
        (c) => !c.lostReason && c.context.stage === "Aguardando Pagamento"
      ).length,
      confirmed: conversations.filter(
        (c) => !c.lostReason && c.context.stage === "Reserva Confirmada"
      ).length,
    }),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      if (conv.lostReason) return false;
      if (chatFilter === "ai" && !conv.aiEnabled) return false;
      if (chatFilter === "human" && conv.aiEnabled) return false;
      if (chatFilter === "groups" && !conv.context.tags.includes("Grupo")) {
        return false;
      }
      if (chatFilter === "whatsapp" && !conv.remoteJid) return false;
      if (
        chatFilter === "payment" &&
        conv.context.stage !== "Aguardando Pagamento"
      ) {
        return false;
      }
      if (
        chatFilter === "confirmed" &&
        conv.context.stage !== "Reserva Confirmada"
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          conv.guestName.toLowerCase().includes(q) ||
          conv.phone.toLowerCase().includes(q) ||
          conv.context.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [conversations, chatFilter, searchQuery]);

  const updateConversation = (
    id: string,
    updater: (conv: Conversation) => Conversation
  ) => {
    setConversations((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  };

  const handleToggleModule = (id: ModuleId) => {
    if (id === "chat" || id === "training") return;
    setEnabledModules((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (!next[id] && activeTab === id) setActiveTab("chat");
      return next;
    });
  };

  const requestAIReply = async (
    history: ChatMessage[],
    context: ReservationContext
  ) => {
    const lastGuestMsg =
      [...history].reverse().find((m) => m.sender === "guest")?.text ?? "";
    if (provider === "simulator") {
      await new Promise((r) => setTimeout(r, 380));
      return {
        reply: generateSimulatedReply(lastGuestMsg, context, hotelSettings),
        providerLabel: "Simulador",
      };
    }

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider,
        systemPrompt: compiledSystemPrompt,
        history: history.map((m) => ({ sender: m.sender, text: m.text })),
        geminiApiKey: geminiApiKey.trim() || undefined,
        geminiModel: geminiModel.trim() || "gemini-2.5-flash",
        ollamaUrl: ollamaUrl.trim(),
        ollamaModel: ollamaModel.trim() || "llama3.2",
      }),
    });
    const data = (await res.json()) as {
      reply?: string;
      providerLabel?: string;
      error?: string;
    };
    if (!res.ok || !data.reply) {
      throw new Error(data.error || "Erro ao obter resposta da IA.");
    }
    return { reply: data.reply, providerLabel: data.providerLabel || provider };
  };

  const handleGenerateSuggestion = async (
    targetConv: Conversation = activeConversation
  ) => {
    if (isSuggesting) return;
    setErrorBanner(null);
    setIsSuggesting(true);
    try {
      const { reply } = await requestAIReply(
        targetConv.messages,
        targetConv.context
      );
      updateConversation(targetConv.id, (c) => ({
        ...c,
        suggestedReply: reply,
      }));
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Erro ao gerar sugestão."
      );
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleSendHumanReply = async (
    textToSend: string,
    overrideStage?: KanbanStage,
    overrideRoomType?: string,
    imageUrl?: string
  ) => {
    const cleaned = textToSend.trim();
    if (!cleaned && !imageUrl) return;

    const convId = activeConversation.id;
    updateConversation(convId, (conv) => ({
      ...conv,
      suggestedReply: undefined,
      pixReceiptAlert:
        overrideStage === "Reserva Confirmada"
          ? undefined
          : conv.pixReceiptAlert,
      context: {
        ...conv.context,
        stage: overrideStage ?? conv.context.stage,
        roomType: overrideRoomType ?? conv.context.roomType,
      },
      messages: [
        ...conv.messages,
        {
          id: `m-${Date.now()}`,
          sender: "human",
          text: cleaned,
          timestamp: getNowTime(),
          imageUrl,
        },
      ],
    }));

    if (activeConversation.remoteJid) {
      try {
        const res = await fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            imageUrl
              ? {
                  action: "send-media",
                  waProvider,
                  number: activeConversation.remoteJid,
                  media: imageUrl,
                  caption: cleaned,
                }
              : {
                  action: "send",
                  waProvider,
                  number: activeConversation.remoteJid,
                  text: cleaned,
                }
          ),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          setErrorBanner(data.error || "Erro ao enviar no WhatsApp.");
        }
      } catch {
        setErrorBanner("Falha ao enviar mensagem para a API de WhatsApp.");
      }
    }
  };

  const handleSendMessage = async (customText?: string) => {
    const text = (customText ?? inputText).trim();
    if (!text || isLoading) return;
    setErrorBanner(null);
    setInputText("");

    if (!activeConversation.aiEnabled) {
      await handleSendHumanReply(text);
      return;
    }

    const convId = activeConversation.id;
    const guestMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      sender: "guest",
      text,
      timestamp: getNowTime(),
    };
    const updatedContext = extractContextFromText(
      text,
      activeConversation.context
    );
    const updatedHistory = [...activeConversation.messages, guestMsg];

    updateConversation(convId, (conv) => ({
      ...conv,
      suggestedReply: undefined,
      context: updatedContext,
      messages: updatedHistory,
    }));

    setIsLoading(true);
    try {
      const { reply, providerLabel } = await requestAIReply(
        updatedHistory,
        updatedContext
      );
      updateConversation(convId, (conv) => ({
        ...conv,
        messages: [
          ...conv.messages,
          {
            id: `m-${Date.now() + 1}`,
            sender: "ai",
            text: reply,
            timestamp: getNowTime(),
            providerLabel,
          },
        ],
      }));
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Erro ao gerar resposta da IA."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulateGuestForCopilot = async (text: string) => {
    const convId = activeConversation.id;
    const guestMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      sender: "guest",
      text,
      timestamp: getNowTime(),
    };
    const updatedConv: Conversation = {
      ...activeConversation,
      context: extractContextFromText(text, activeConversation.context),
      messages: [...activeConversation.messages, guestMsg],
      suggestedReply: undefined,
    };
    updateConversation(convId, () => updatedConv);
    await handleGenerateSuggestion(updatedConv);
  };

  const handleCreateConversation = () => {
    const n = conversations.length + 1;
    const newConv: Conversation = {
      id: `conv-${Date.now()}`,
      guestName: `Hóspede Teste #${n}`,
      phone: `+55 81 99${Math.floor(100 + Math.random() * 899)}-${Math.floor(1000 + Math.random() * 8999)}`,
      createdAt: `Hoje • ${getNowTime()}`,
      aiEnabled: true,
      notes: [],
      context: { stage: "Novo Lead", tags: ["Simulação"] },
      messages: [
        {
          id: `m-${Date.now()}`,
          sender: "ai",
          text: `Olá! Bem-vindo ao ${hotelSettings.hotelName}. Como posso ajudar com a sua reserva hoje?`,
          timestamp: getNowTime(),
          providerLabel: "Sistema",
        },
      ],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveId(newConv.id);
    setActiveTab("chat");
    setChatFilter("all");
  };

  const handleExportLeadsCsv = () => {
    const headers = [
      "Nome",
      "Telefone",
      "Etapa",
      "Check-in",
      "Check-out",
      "Quarto",
      "Hospedes",
      "Tags",
      "Motivo Perda",
    ];
    const rows = conversations.map((c) => [
      c.guestName,
      c.phone,
      c.context.stage,
      c.context.checkIn ?? "",
      c.context.checkOut ?? "",
      c.context.roomType ?? "",
      c.context.guests ?? "",
      c.context.tags.join(" | "),
      c.lostReason ?? "",
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(";"))
        .join("\n");
    downloadFile("hotel-leads.csv", csv, "text/csv;charset=utf-8;");
  };

  const handleExportActiveGroupCsv = () => {
    const grp = groups.find((g) => g.id === activeGroupId) ?? groups[0];
    if (!grp) return;
    const headers = [
      "Grupo",
      "Quarto",
      "Categoria",
      "Hospedes",
      "Valor (R$)",
      "CPF",
      "Pix",
    ];
    const rows = grp.rooms.map((r) => [
      grp.name,
      r.label,
      r.roomCategory,
      r.guests,
      r.amount.toFixed(2).replace(".", ","),
      r.docsOk ? "OK" : "Pendente",
      r.paid ? "Pago" : "Pendente",
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(";"))
        .join("\n");
    downloadFile(
      `rooming-list-${grp.name.toLowerCase().replace(/\s+/g, "-")}.csv`,
      csv,
      "text/csv;charset=utf-8;"
    );
  };

  const handleExportBackupJson = () => {
    downloadFile(
      `hotel-ai-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(
        {
          enabledModules,
          conversations,
          hotelSettings,
          templates,
          groups,
          occupancy,
          preCheckins,
          guests,
          companies,
          commissions,
          shiftNotes,
          hotelPrompt,
          provider,
        },
        null,
        2
      ),
      "application/json"
    );
    setBackupMessage("Backup exportado com sucesso!");
    setTimeout(() => setBackupMessage(null), 3000);
  };

  const handleImportBackupJson = (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.enabledModules) setEnabledModules(parsed.enabledModules);
        if (parsed.conversations?.length) {
          setConversations(parsed.conversations);
          setActiveId(parsed.conversations[0].id);
        }
        if (parsed.hotelSettings) setHotelSettings(parsed.hotelSettings);
        if (parsed.templates?.length) setTemplates(parsed.templates);
        if (parsed.groups?.length) {
          setGroups(parsed.groups);
          setActiveGroupId(parsed.groups[0].id);
        }
        if (parsed.occupancy) setOccupancy(parsed.occupancy);
        if (parsed.preCheckins) setPreCheckins(parsed.preCheckins);
        if (parsed.guests) setGuests(parsed.guests);
        if (parsed.companies) setCompanies(parsed.companies);
        if (parsed.commissions) setCommissions(parsed.commissions);
        if (parsed.shiftNotes) setShiftNotes(parsed.shiftNotes);
        if (parsed.hotelPrompt) setHotelPrompt(parsed.hotelPrompt);
        if (parsed.provider) setProvider(parsed.provider);
        setBackupMessage("Backup restaurado com sucesso!");
        setTimeout(() => setBackupMessage(null), 3000);
      } catch {
        setBackupMessage("Arquivo JSON inválido.");
      }
    };
    reader.readAsText(file);
  };

  const handleConnectWhatsApp = async () => {
    setWaError(null);
    setWaLoading(true);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connect",
          waProvider,
          baseUrl: evolutionUrl,
          apiKey: evolutionApiKey,
          instanceName,
        }),
      });
      const data = (await res.json()) as {
        status?: WhatsAppStatus;
        qrCode?: string | null;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Erro ao gerar QR Code.");
      if (data.status === "connected") {
        setWhatsappStatus("connected");
        setQrCodeBase64(null);
      } else if (data.qrCode) {
        setQrCodeBase64(data.qrCode);
        setWhatsappStatus("qr_ready");
      }
    } catch (err) {
      setWaError(
        err instanceof Error ? err.message : "Erro ao conectar API de WhatsApp."
      );
    } finally {
      setWaLoading(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    setWaError(null);
    setWaLoading(true);
    try {
      await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "disconnect",
          waProvider,
          baseUrl: evolutionUrl,
          apiKey: evolutionApiKey,
          instanceName,
        }),
      });
      setWhatsappStatus("disconnected");
      setQrCodeBase64(null);
    } finally {
      setWaLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F5F6FA] text-[#1D1C2B]">
      <Sidebar
        activeTab={activeTab}
        enabledModules={enabledModules}
        provider={provider}
        geminiModel={geminiModel}
        ollamaModel={ollamaModel}
        hotelName={hotelSettings.hotelName}
        logoUrl={hotelSettings.logoUrl}
        brandColor={hotelSettings.brandColor}
        whatsappStatus={whatsappStatus}
        counts={{
          conversations: filterCounts.all,
          groups: groups.length,
          waitingPix: filterCounts.payment,
          precheckins: preCheckins.filter(
            (p) => p.status !== "Lançado no TOTVS"
          ).length,
        }}
        onSelectTab={setActiveTab}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          activeTab={activeTab}
          chatFilter={chatFilter}
          hotelName={hotelSettings.hotelName}
          logoUrl={hotelSettings.logoUrl}
          brandColor={hotelSettings.brandColor}
          enabledModules={enabledModules}
          whatsappStatus={whatsappStatus}
          filterCounts={filterCounts}
          onChangeChatFilter={setChatFilter}
          onSelectTab={setActiveTab}
          onCreateConversation={handleCreateConversation}
        />

        {activeTab === "dashboard" && enabledModules.dashboard && (
          <DashboardModule
            conversations={conversations}
            groups={groups}
            shiftNotes={shiftNotes}
            hotelSettings={hotelSettings}
            provider={provider}
            whatsappStatus={whatsappStatus}
            enabledModules={enabledModules}
            backupMessage={backupMessage}
            onToggleModule={handleToggleModule}
            onOpenKanban={() => setActiveTab("kanban")}
            onOpenChat={(convId) => {
              setActiveId(convId);
              setActiveTab("chat");
            }}
            onSendFollowUpToChat={(convId) => {
              const target = conversations.find((c) => c.id === convId);
              if (target) {
                const tpl =
                  templates.find((t) => t.id === "tpl-followup") ??
                  DEFAULT_TEMPLATES[3];
                setActiveId(convId);
                setInputText(
                  fillTemplateVariables(tpl.body, target, hotelSettings)
                );
                setActiveTab("chat");
              }
            }}
            onOpenGroups={() => setActiveTab("groups")}
            onOpenWhatsApp={() => setActiveTab("whatsapp")}
            onUpdateShiftNotes={setShiftNotes}
            onExportLeadsCsv={handleExportLeadsCsv}
            onExportActiveGroupCsv={handleExportActiveGroupCsv}
            onExportBackupJson={handleExportBackupJson}
            onImportBackupJson={handleImportBackupJson}
          />
        )}

        {activeTab === "chat" && (
          <ChatModule
            conversations={filteredConversations}
            activeConversation={activeConversation}
            hotelSettings={hotelSettings}
            templates={templates}
            enabledModules={enabledModules}
            provider={provider}
            inputText={inputText}
            searchQuery={searchQuery}
            isLoading={isLoading}
            isSuggesting={isSuggesting}
            errorBanner={errorBanner}
            onChangeSearch={setSearchQuery}
            onChangeInput={setInputText}
            onSelectConversation={(id) => {
              setActiveId(id);
              setErrorBanner(null);
            }}
            onToggleAI={() => {
              const nextState = !activeConversation.aiEnabled;
              updateConversation(activeConversation.id, (c) => ({
                ...c,
                aiEnabled: nextState,
              }));
              if (activeConversation.remoteJid) {
                void fetch("/api/whatsapp", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "toggle-ai",
                    conversationId: activeConversation.id,
                    aiEnabled: nextState,
                  }),
                });
              }
            }}
            onSendMessage={handleSendMessage}
            onSimulateGuestForCopilot={handleSimulateGuestForCopilot}
            onGenerateSuggestion={() => handleGenerateSuggestion()}
            onSendHumanReply={handleSendHumanReply}
            onDismissSuggestion={() =>
              updateConversation(activeConversation.id, (c) => ({
                ...c,
                suggestedReply: undefined,
              }))
            }
            onStageChange={(convId, stage) =>
              updateConversation(convId, (c) => ({
                ...c,
                context: { ...c.context, stage },
              }))
            }
            onUpdateConversation={updateConversation}
            onChangeProvider={setProvider}
            onConfirmAndSendVoucher={async () => {
              const tpl =
                templates.find((t) => t.id === "tpl-voucher") ??
                DEFAULT_TEMPLATES[2];
              await handleSendHumanReply(
                fillTemplateVariables(
                  tpl.body,
                  activeConversation,
                  hotelSettings
                ),
                "Reserva Confirmada"
              );
            }}
          />
        )}

        {activeTab === "kanban" && enabledModules.kanban && (
          <KanbanModule
            conversations={conversations}
            onCreateConversation={handleCreateConversation}
            onOpenChat={(convId) => {
              setActiveId(convId);
              setActiveTab("chat");
            }}
            onStageChange={(convId, stage) =>
              updateConversation(convId, (c) => ({
                ...c,
                context: { ...c.context, stage },
              }))
            }
            onMarkLost={(convId, reason) =>
              updateConversation(convId, (c) => ({ ...c, lostReason: reason }))
            }
          />
        )}

        {activeTab === "precheckin" && enabledModules.precheckin && (
          <PreCheckinModule
            records={preCheckins}
            activeConversation={activeConversation}
            hotelSettings={hotelSettings}
            onUpdateRecords={setPreCheckins}
            onSendFormToChat={(text) => {
              setInputText(text);
              setActiveTab("chat");
            }}
          />
        )}

        {activeTab === "occupancy" && enabledModules.occupancy && (
          <OccupancyModule
            hotelSettings={hotelSettings}
            occupancy={occupancy}
            onUpdateOccupancy={setOccupancy}
          />
        )}

        {activeTab === "groups" && enabledModules.groups && (
          <GroupsModule
            groups={groups}
            activeGroupId={activeGroupId}
            hotelSettings={hotelSettings}
            activeConversation={activeConversation}
            onSelectGroup={setActiveGroupId}
            onUpdateGroups={setGroups}
            onSendGroupQuoteToChat={async (message) => {
              await handleSendHumanReply(
                message,
                "Cotação Enviada",
                "Grupo Multi-Quartos"
              );
              updateConversation(activeConversation.id, (conv) => ({
                ...conv,
                context: {
                  ...conv.context,
                  tags: conv.context.tags.includes("Grupo")
                    ? conv.context.tags
                    : [...conv.context.tags, "Grupo"],
                },
              }));
              setActiveTab("chat");
            }}
            onSendReminderDraftToChat={(draft) => {
              setInputText(draft);
              setActiveTab("chat");
            }}
            onExportActiveGroupCsv={handleExportActiveGroupCsv}
          />
        )}

        {activeTab === "clients" && enabledModules.clients && (
          <ClientsModule
            guests={guests}
            companies={companies}
            onUpdateGuests={setGuests}
          />
        )}

        {activeTab === "partners" && enabledModules.partners && (
          <PartnersModule
            companies={companies}
            commissions={commissions}
            guests={guests}
            onUpdateCompanies={setCompanies}
            onUpdateCommissions={setCommissions}
          />
        )}

        {activeTab === "rooms" && enabledModules.rooms && (
          <RoomsModule
            hotelSettings={hotelSettings}
            onUpdateSettings={setHotelSettings}
          />
        )}

        {activeTab === "templates" && enabledModules.templates && (
          <TemplatesModule
            templates={templates}
            activeConversation={activeConversation}
            hotelSettings={hotelSettings}
            onUpdateTemplates={setTemplates}
            onUseTemplateInChat={(filled) => {
              setInputText(filled);
              setActiveTab("chat");
            }}
          />
        )}

        {activeTab === "whatsapp" && enabledModules.whatsapp && (
          <WhatsAppModule
            waProvider={waProvider}
            whatsappStatus={whatsappStatus}
            evolutionUrl={evolutionUrl}
            evolutionApiKey={evolutionApiKey}
            instanceName={instanceName}
            qrCodeBase64={qrCodeBase64}
            waLoading={waLoading}
            waError={waError}
            webhookUrl={webhookUrl}
            onChangeWaProvider={(next) => {
              setWaProvider(next);
              setWaError(null);
              setWhatsappStatus("disconnected");
              setQrCodeBase64(null);
              if (next === "waha") {
                setEvolutionUrl("http://127.0.0.1:3001");
                setEvolutionApiKey("hotelai123");
                setInstanceName("default");
              } else {
                setEvolutionUrl("http://127.0.0.1:8080");
                setEvolutionApiKey("");
                setInstanceName("hotel-recepcao");
              }
            }}
            onChangeEvolutionUrl={setEvolutionUrl}
            onChangeEvolutionApiKey={setEvolutionApiKey}
            onChangeInstanceName={setInstanceName}
            onConnect={handleConnectWhatsApp}
            onDisconnect={handleDisconnectWhatsApp}
          />
        )}

        {activeTab === "training" && (
          <TrainingModule
            provider={provider}
            geminiApiKey={geminiApiKey}
            geminiModel={geminiModel}
            ollamaUrl={ollamaUrl}
            ollamaModel={ollamaModel}
            hotelPrompt={hotelPrompt}
            onChangeProvider={setProvider}
            onChangeGeminiApiKey={setGeminiApiKey}
            onChangeGeminiModel={setGeminiModel}
            onChangeOllamaUrl={setOllamaUrl}
            onChangeOllamaModel={setOllamaModel}
            onChangeHotelPrompt={setHotelPrompt}
          />
        )}
      </div>
    </div>
  );
}
