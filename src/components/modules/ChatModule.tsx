"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  BedDouble,
  Bot,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  Image as ImageIcon,
  Loader2,
  PauseCircle,
  Pencil,
  Percent,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Tag,
  UserCheck,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type AIProvider,
  formatBRL,
  getNowTime,
  type HotelSettings,
  type KanbanStage,
} from "@/lib/ai-service";
import {
  type Conversation,
  type EnabledModulesMap,
  fillTemplateVariables,
  getAvatarColor,
  getInitials,
  KANBAN_STAGES,
  type MessageTemplate,
  QUICK_PROMPTS,
  STAGE_BADGE,
} from "@/lib/modules-config";

interface ChatModuleProps {
  conversations: Conversation[];
  activeConversation: Conversation;
  hotelSettings: HotelSettings;
  templates: MessageTemplate[];
  enabledModules: EnabledModulesMap;
  provider: AIProvider;
  inputText: string;
  searchQuery: string;
  isLoading: boolean;
  isSuggesting: boolean;
  errorBanner: string | null;
  onChangeSearch: (q: string) => void;
  onChangeInput: (v: string) => void;
  onSelectConversation: (id: string) => void;
  onToggleAI: () => void;
  onSendMessage: (customText?: string) => Promise<void>;
  onSimulateGuestForCopilot: (text: string) => Promise<void>;
  onGenerateSuggestion: () => Promise<void>;
  onSendHumanReply: (
    text: string,
    overrideStage?: KanbanStage,
    overrideRoomType?: string,
    imageUrl?: string
  ) => Promise<void>;
  onDismissSuggestion: () => void;
  onStageChange: (convId: string, stage: KanbanStage) => void;
  onUpdateConversation: (
    id: string,
    updater: (conv: Conversation) => Conversation
  ) => void;
  onChangeProvider: (p: AIProvider) => void;
  onConfirmAndSendVoucher: () => Promise<void>;
}

export function ChatModule({
  conversations,
  activeConversation,
  hotelSettings,
  templates,
  enabledModules,
  provider,
  inputText,
  searchQuery,
  isLoading,
  isSuggesting,
  errorBanner,
  onChangeSearch,
  onChangeInput,
  onSelectConversation,
  onToggleAI,
  onSendMessage,
  onSimulateGuestForCopilot,
  onGenerateSuggestion,
  onSendHumanReply,
  onDismissSuggestion,
  onStageChange,
  onUpdateConversation,
  onChangeProvider,
  onConfirmAndSendVoucher,
}: ChatModuleProps) {
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");
  const [newNoteInput, setNewNoteInput] = useState("");
  const [openGeneral, setOpenGeneral] = useState(true);
  const [openQuoteCalc, setOpenQuoteCalc] = useState(true);
  const [openNotes, setOpenNotes] = useState(false);
  const [openTags, setOpenTags] = useState(false);
  const [openAIEngine, setOpenAIEngine] = useState(false);

  const [quoteRoomId, setQuoteRoomId] = useState(
    hotelSettings.rooms[0]?.id ?? ""
  );
  const [quoteNights, setQuoteNights] = useState(2);
  const [quoteIncludePet, setQuoteIncludePet] = useState(false);
  const [quoteExtraBeds, setQuoteExtraBeds] = useState(0);
  const [quoteDiscountPercent, setQuoteDiscountPercent] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length, isLoading]);

  const selectedQuoteRoom =
    hotelSettings.rooms.find((r) => r.id === quoteRoomId) ??
    hotelSettings.rooms[0];

  const nightsSafe = Math.max(1, quoteNights);
  const quoteSubtotal =
    (selectedQuoteRoom?.pricePerNight ?? 0) * nightsSafe +
    quoteExtraBeds * hotelSettings.extraBedFee * nightsSafe +
    (quoteIncludePet ? hotelSettings.petFee : 0);
  const quoteDiscountValue =
    (quoteSubtotal * Math.min(100, Math.max(0, quoteDiscountPercent))) / 100;
  const quoteTotal = Math.max(0, quoteSubtotal - quoteDiscountValue);
  const quoteDeposit = (quoteTotal * hotelSettings.depositPercent) / 100;

  const handleSendQuickQuote = async () => {
    if (!selectedQuoteRoom) return;
    const periodLine =
      activeConversation.context.checkIn && activeConversation.context.checkOut
        ? `📅 Período: ${activeConversation.context.checkIn} a ${activeConversation.context.checkOut} (${nightsSafe} diária${nightsSafe > 1 ? "s" : ""})`
        : `📅 Diárias: ${nightsSafe} noite${nightsSafe > 1 ? "s" : ""}`;
    const extraBedLine =
      quoteExtraBeds > 0
        ? `\n🛏️ Cama extra (${quoteExtraBeds}x): ${formatBRL(quoteExtraBeds * hotelSettings.extraBedFee * nightsSafe)}`
        : "";
    const petLine = quoteIncludePet
      ? `\n🐾 Taxa Pet: ${formatBRL(hotelSettings.petFee)}`
      : "";
    const discountLine =
      quoteDiscountPercent > 0
        ? `\n💵 Subtotal: ${formatBRL(quoteSubtotal)}\n🏷️ Desconto (${quoteDiscountPercent}%): *-${formatBRL(quoteDiscountValue)}*`
        : "";

    const quoteMessage = `✨ *Cotação — ${hotelSettings.hotelName}*

🛏️ Quarto: *${selectedQuoteRoom.name}*
${periodLine}
☕ Café da manhã incluso (${hotelSettings.breakfastHours})
💰 Diária: ${formatBRL(selectedQuoteRoom.pricePerNight)}${extraBedLine}${petLine}${discountLine}

✅ *Total: ${formatBRL(quoteTotal)}*
📲 Sinal para confirmação (${hotelSettings.depositPercent}%): *${formatBRL(quoteDeposit)}*
🔑 Chave Pix: ${hotelSettings.pixKey}

Deseja confirmar sua reserva?`;

    await onSendHumanReply(
      quoteMessage,
      "Cotação Enviada",
      selectedQuoteRoom.name
    );
  };

  const handleSendRoomCoverPhoto = async () => {
    const photo = selectedQuoteRoom?.photos?.[0];
    if (!photo || !selectedQuoteRoom) return;
    await onSendHumanReply(
      `📸 Foto do quarto *${selectedQuoteRoom.name}* — ${hotelSettings.hotelName}`,
      undefined,
      selectedQuoteRoom.name,
      photo
    );
  };

  const handleAddNote = () => {
    const cleaned = newNoteInput.trim();
    if (!cleaned) return;
    onUpdateConversation(activeConversation.id, (conv) => ({
      ...conv,
      notes: [
        {
          id: `note-${Date.now()}`,
          text: cleaned,
          date: `Hoje, ${getNowTime()}`,
        },
        ...conv.notes,
      ],
    }));
    setNewNoteInput("");
  };

  const handleAddTag = () => {
    const cleaned = newTagInput.trim();
    if (!cleaned) return;
    onUpdateConversation(activeConversation.id, (conv) => {
      if (conv.context.tags.includes(cleaned)) return conv;
      return {
        ...conv,
        context: { ...conv.context, tags: [...conv.context.tags, cleaned] },
      };
    });
    setNewTagInput("");
  };

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 px-6 pb-5 lg:grid-cols-[270px_1fr_300px]">
      {/* Painel 1: Lista de Conversas */}
      <section className="hidden min-h-0 flex-col rounded-2xl bg-white p-3.5 shadow-xs lg:flex">
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#9E9DA8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Buscar hóspede..."
            className="h-9 w-full rounded-xl bg-[#F5F6FA] pl-9 pr-3 text-xs text-[#1D1C2B] outline-none placeholder:text-[#9E9DA8] focus:ring-2 focus:ring-[#8B7CFF]/30"
          />
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
          {conversations.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#9E9DA8]">
              Nenhuma conversa encontrada.
            </p>
          ) : (
            conversations.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = conv.id === activeConversation.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={cn(
                    "w-full rounded-xl p-2.5 text-left transition-all",
                    isSelected ? "bg-[#F3F2FF]" : "hover:bg-[#F8F8FC]"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        getAvatarColor(conv.guestName)
                      )}
                    >
                      {getInitials(conv.guestName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold text-[#1D1C2B]">
                          {conv.guestName}
                        </span>
                        <span className="shrink-0 text-[10px] text-[#9E9DA8]">
                          {lastMsg?.timestamp}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-[#8E8D9A]">
                        {conv.phone}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <p className="truncate text-[11px] text-[#5B5A68]">
                          {lastMsg?.text}
                        </p>
                        {conv.pixReceiptAlert ? (
                          <BadgeCheck className="size-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          conv.suggestedReply && (
                            <Sparkles className="size-3 shrink-0 text-[#8B7CFF]" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Painel 2: Área do Chat */}
      <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#F0F1F6] px-5 py-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex size-9 items-center justify-center rounded-full text-xs font-bold",
                getAvatarColor(activeConversation.guestName)
              )}
            >
              {getInitials(activeConversation.guestName)}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1D1C2B]">
                {activeConversation.guestName}
              </p>
              <p className="text-[11px] text-[#8E8D9A]">
                {activeConversation.phone}
                {activeConversation.remoteJid
                  ? " • WhatsApp conectado"
                  : " • Simulador"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleAI}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
              activeConversation.aiEnabled
                ? "bg-[#F5F6FA] text-[#1D1C2B] hover:bg-[#ECECF5]"
                : "bg-[#8B7CFF] text-white hover:bg-[#7A6AF5]"
            )}
          >
            {activeConversation.aiEnabled ? (
              <>
                <PauseCircle className="size-3.5 text-amber-500" />
                Modo Copiloto
              </>
            ) : (
              <>
                <PlayCircle className="size-3.5" />
                Reativar Auto-IA
              </>
            )}
          </button>
        </div>

        {/* Alerta de Comprovante Pix */}
        {activeConversation.pixReceiptAlert && (
          <div className="mx-5 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <BadgeCheck className="size-4 text-emerald-600" />
              {activeConversation.pixReceiptAlert}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void onConfirmAndSendVoucher()}
                className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
              >
                Confirmar &amp; Voucher
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateConversation(activeConversation.id, (c) => ({
                    ...c,
                    pixReceiptAlert: undefined,
                  }))
                }
                className="text-emerald-700 hover:text-emerald-900"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        )}

        {errorBanner && (
          <div className="mx-5 mt-3 flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs text-rose-600">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto bg-[#F7F8FC] px-5 py-5">
          {activeConversation.messages.map((msg) => {
            const isGuest = msg.sender === "guest";
            const isHuman = msg.sender === "human";

            return (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col",
                  isGuest ? "items-start" : "items-end"
                )}
              >
                <div className="mb-1.5 flex items-center gap-2 px-1 text-[11px] text-[#8E8D9A]">
                  {isGuest ? (
                    <>
                      <span
                        className={cn(
                          "flex size-5 items-center justify-center rounded-full text-[9px] font-bold",
                          getAvatarColor(activeConversation.guestName)
                        )}
                      >
                        {getInitials(activeConversation.guestName)}
                      </span>
                      <span className="font-semibold text-[#1D1C2B]">
                        {activeConversation.guestName}
                      </span>
                      <span>{msg.timestamp}</span>
                    </>
                  ) : (
                    <>
                      <span>{msg.timestamp}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#5B5A68]">
                        {isHuman ? (
                          <>
                            <UserCheck className="size-3 text-[#8B7CFF]" />
                            via Recepção
                          </>
                        ) : (
                          <>
                            <Bot className="size-3 text-[#8B7CFF]" />
                            via {msg.providerLabel || "IA"}
                          </>
                        )}
                      </span>
                    </>
                  )}
                </div>

                <div
                  className={cn(
                    "max-w-[78%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
                    isGuest
                      ? "rounded-tl-sm bg-white text-[#1D1C2B]"
                      : isHuman
                        ? "rounded-tr-sm bg-[#E8E5FF] text-[#1D1C2B]"
                        : "rounded-tr-sm bg-[#D8EEFF] text-[#1D1C2B]"
                  )}
                >
                  {msg.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={msg.imageUrl}
                      alt="Foto enviada"
                      className="mb-2 max-h-44 rounded-xl object-cover"
                    />
                  )}
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex justify-end">
              <div className="rounded-2xl rounded-tr-sm bg-[#D8EEFF] px-4 py-2.5 text-xs font-medium text-[#1D1C2B]">
                IA elaborando resposta...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {(activeConversation.suggestedReply || isSuggesting) && (
          <div className="bg-[#F7F8FC] px-4 pb-2">
            <div className="rounded-2xl border border-[#8B7CFF]/30 bg-[#F3F2FF] p-3.5 shadow-xs">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5749C9]">
                  <Sparkles className="size-3.5" />
                  Sugestão da IA para resposta
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isSuggesting}
                    onClick={() => void onGenerateSuggestion()}
                    className="rounded-full p-1 text-[#6C5CE7] hover:bg-white/70 disabled:opacity-40"
                  >
                    <RefreshCw
                      className={cn("size-3.5", isSuggesting && "animate-spin")}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={onDismissSuggestion}
                    className="rounded-full p-1 text-[#8E8D9A] hover:bg-white/70"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              {isSuggesting ? (
                <p className="text-xs text-[#6E6D7A]">
                  Analisando a conversa para sugerir a melhor resposta...
                </p>
              ) : (
                <>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[#1D1C2B]">
                    {activeConversation.suggestedReply}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeConversation.suggestedReply) return;
                        void onSendHumanReply(
                          activeConversation.suggestedReply
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#8B7CFF] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:bg-[#7A6AF5]"
                    >
                      <Send className="size-3" />
                      Enviar agora
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeConversation.suggestedReply) return;
                        onChangeInput(activeConversation.suggestedReply);
                        onDismissSuggestion();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#1D1C2B] shadow-xs hover:bg-[#ECEBFF]"
                    >
                      <Pencil className="size-3" />
                      Editar antes de enviar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {enabledModules.templates && showTemplatePicker && (
          <div className="bg-[#F7F8FC] px-4 pb-2">
            <div className="rounded-2xl border border-[#E6E7F0] bg-white p-3 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#1D1C2B]">
                  Inserir Template
                </span>
                <button
                  type="button"
                  onClick={() => setShowTemplatePicker(false)}
                  className="text-[#8E8D9A] hover:text-[#1D1C2B]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {templates.map((tpl) => {
                  const preview = fillTemplateVariables(
                    tpl.body,
                    activeConversation,
                    hotelSettings
                  );
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onChangeInput(preview);
                        setShowTemplatePicker(false);
                      }}
                      className="rounded-xl bg-[#F7F8FC] p-2.5 text-left transition-colors hover:bg-[#F3F2FF]"
                    >
                      <p className="text-[11px] font-semibold text-[#1D1C2B]">
                        {tpl.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-[#6E6D7A]">
                        {preview}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {!activeConversation.remoteJid && (
          <div className="flex items-center gap-1.5 overflow-x-auto bg-[#F7F8FC] px-5 pb-2">
            <span className="shrink-0 text-[10px] font-semibold uppercase text-[#9E9DA8]">
              {activeConversation.aiEnabled
                ? "Testar hóspede:"
                : "Simular cliente:"}
            </span>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isLoading || isSuggesting}
                onClick={() =>
                  activeConversation.aiEnabled
                    ? void onSendMessage(prompt)
                    : void onSimulateGuestForCopilot(prompt)
                }
                className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#5B5A68] shadow-xs transition-colors hover:bg-[#ECEBFF] hover:text-[#5749C9] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <div className="bg-[#F7F8FC] p-3.5 pt-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setShowTemplatePicker(false);
              void onSendMessage();
            }}
            className="flex items-center gap-1.5 rounded-full bg-white p-1.5 pl-3 shadow-xs"
          >
            {enabledModules.templates && (
              <button
                type="button"
                onClick={() => setShowTemplatePicker((v) => !v)}
                title="Inserir template pronto"
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors",
                  showTemplatePicker
                    ? "bg-[#1D1C2B] text-white"
                    : "bg-[#F5F6FA] text-[#5B5A68] hover:bg-[#ECECF5]"
                )}
              >
                <FileText className="size-4" />
              </button>
            )}

            <input
              type="text"
              value={inputText}
              onChange={(e) => onChangeInput(e.target.value)}
              placeholder={
                activeConversation.aiEnabled
                  ? "Digite como se fosse o hóspede no WhatsApp..."
                  : "Responder como recepção..."
              }
              className="h-9 flex-1 bg-transparent px-1.5 text-xs text-[#1D1C2B] outline-none placeholder:text-[#9E9DA8]"
            />

            <button
              type="button"
              disabled={isSuggesting}
              onClick={() => void onGenerateSuggestion()}
              title="Sugerir resposta com IA"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F3F2FF] text-[#6C5CE7] transition-colors hover:bg-[#E6E3FF] disabled:opacity-40"
            >
              {isSuggesting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Wand2 className="size-4" />
              )}
            </button>

            <button
              type="submit"
              disabled={isLoading || !inputText.trim()}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#8B7CFF] text-white shadow-sm transition-colors hover:bg-[#7A6AF5] disabled:opacity-40"
              aria-label="Enviar mensagem"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Painel 3: Detalhes do Hóspede */}
      <section className="hidden min-h-0 flex-col space-y-3 overflow-y-auto rounded-2xl bg-white p-4 shadow-xs lg:flex">
        <div>
          <button
            type="button"
            onClick={() => setOpenGeneral((v) => !v)}
            className="flex w-full items-center justify-between py-1 text-xs font-semibold text-[#1D1C2B]"
          >
            <span>Informações Gerais</span>
            {openGeneral ? (
              <ChevronUp className="size-4 text-[#8E8D9A]" />
            ) : (
              <ChevronDown className="size-4 text-[#8E8D9A]" />
            )}
          </button>

          {openGeneral && (
            <div className="mt-2.5 space-y-3 rounded-xl bg-[#F7F8FC] p-3.5">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full text-xs font-bold",
                    getAvatarColor(activeConversation.guestName)
                  )}
                >
                  {getInitials(activeConversation.guestName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#1D1C2B]">
                    {activeConversation.guestName}
                  </p>
                  <p className="truncate text-[11px] text-[#8E8D9A]">
                    {activeConversation.phone}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-[11px]">
                <div>
                  <span className="mb-1 block text-[#8E8D9A]">
                    Etapa do Funil
                  </span>
                  <select
                    value={activeConversation.context.stage}
                    onChange={(e) =>
                      onStageChange(
                        activeConversation.id,
                        e.target.value as KanbanStage
                      )
                    }
                    className={cn(
                      "h-7 w-full rounded-full px-2.5 text-[11px] font-semibold outline-none",
                      STAGE_BADGE[activeConversation.context.stage]
                    )}
                  >
                    {KANBAN_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-1.5 border-t border-[#EAEBF2] pt-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#8E8D9A]">
                      <Calendar className="size-3" /> Período
                    </span>
                    <span className="font-semibold text-[#1D1C2B]">
                      {activeConversation.context.checkIn
                        ? `${activeConversation.context.checkIn}${
                            activeConversation.context.checkOut
                              ? ` → ${activeConversation.context.checkOut}`
                              : ""
                          }`
                        : "A definir"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#8E8D9A]">
                      <Users className="size-3" /> Hóspedes
                    </span>
                    <span className="font-semibold text-[#1D1C2B]">
                      {activeConversation.context.guests ?? "A definir"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[#8E8D9A]">
                      <BedDouble className="size-3" /> Quarto
                    </span>
                    <span className="font-semibold text-[#1D1C2B]">
                      {activeConversation.context.roomType ?? "A definir"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onConfirmAndSendVoucher()}
                  className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  <BadgeCheck className="size-3.5" />
                  Confirmar &amp; Enviar Voucher
                </button>
              </div>
            </div>
          )}
        </div>

        {enabledModules.rooms && (
          <>
            <hr className="border-[#F0F1F6]" />
            <div>
              <button
                type="button"
                onClick={() => setOpenQuoteCalc((v) => !v)}
                className="flex w-full items-center justify-between py-1 text-xs font-semibold text-[#1D1C2B]"
              >
                <span className="flex items-center gap-1.5">
                  <Calculator className="size-3.5 text-[#8B7CFF]" />
                  Cotação Rápida
                </span>
                {openQuoteCalc ? (
                  <ChevronUp className="size-4 text-[#8E8D9A]" />
                ) : (
                  <ChevronDown className="size-4 text-[#8E8D9A]" />
                )}
              </button>

              {openQuoteCalc && (
                <div className="mt-2 space-y-2.5 rounded-xl bg-[#F7F8FC] p-3">
                  <select
                    value={selectedQuoteRoom?.id ?? ""}
                    onChange={(e) => setQuoteRoomId(e.target.value)}
                    className="h-8 w-full rounded-lg bg-white px-2 text-[11px] font-medium outline-none"
                  >
                    {hotelSettings.rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name} ({formatBRL(room.pricePerNight)})
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-3 gap-1.5">
                    <div>
                      <label className="mb-1 block text-[9px] font-semibold text-[#8E8D9A]">
                        Diárias
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={quoteNights}
                        onChange={(e) =>
                          setQuoteNights(Math.max(1, Number(e.target.value)))
                        }
                        className="h-8 w-full rounded-lg bg-white px-2 text-xs font-semibold outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[9px] font-semibold text-[#8E8D9A]">
                        Cama Extra
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={3}
                        value={quoteExtraBeds}
                        onChange={(e) =>
                          setQuoteExtraBeds(Math.max(0, Number(e.target.value)))
                        }
                        className="h-8 w-full rounded-lg bg-white px-2 text-xs font-semibold outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[9px] font-semibold text-[#8E8D9A]">
                        Desc. (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={quoteDiscountPercent}
                        onChange={(e) =>
                          setQuoteDiscountPercent(
                            Math.min(100, Math.max(0, Number(e.target.value)))
                          )
                        }
                        className="h-8 w-full rounded-lg bg-white px-2 text-xs font-semibold outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      {[0, 5, 10, 15].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setQuoteDiscountPercent(pct)}
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors",
                            quoteDiscountPercent === pct
                              ? "bg-[#8B7CFF] text-white"
                              : "bg-white text-[#5B5A68] hover:bg-[#ECEBFF]"
                          )}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>

                    <label className="flex cursor-pointer items-center gap-1 text-[10px] font-medium text-[#5B5A68]">
                      <input
                        type="checkbox"
                        checked={quoteIncludePet}
                        onChange={(e) => setQuoteIncludePet(e.target.checked)}
                        className="accent-[#8B7CFF]"
                      />
                      Pet
                    </label>
                  </div>

                  <div className="space-y-1 rounded-lg bg-white p-2.5 text-[11px]">
                    {quoteDiscountPercent > 0 && (
                      <>
                        <div className="flex justify-between text-[#8E8D9A]">
                          <span>Subtotal</span>
                          <span>{formatBRL(quoteSubtotal)}</span>
                        </div>
                        <div className="flex items-center justify-between rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                          <span className="inline-flex items-center gap-0.5 font-semibold">
                            <Percent className="size-2.5" />
                            Desconto ({quoteDiscountPercent}%)
                          </span>
                          <span className="font-bold">
                            -{formatBRL(quoteDiscountValue)}
                          </span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#8E8D9A]">Total</span>
                      <span className="font-bold text-[#1D1C2B]">
                        {formatBRL(quoteTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8E8D9A]">
                        Sinal Pix ({hotelSettings.depositPercent}%)
                      </span>
                      <span className="font-bold text-[#5749C9]">
                        {formatBRL(quoteDeposit)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleSendQuickQuote()}
                      className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1D1C2B] py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#2E2C42]"
                    >
                      <Send className="size-3" />
                      Enviar Cotação no Chat
                    </button>

                    {selectedQuoteRoom?.photos?.[0] && (
                      <button
                        type="button"
                        onClick={() => void handleSendRoomCoverPhoto()}
                        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-white py-1.5 text-[11px] font-semibold text-[#5749C9] shadow-xs hover:bg-[#ECEBFF]"
                      >
                        <ImageIcon className="size-3" />
                        Enviar Foto do Quarto
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        <hr className="border-[#F0F1F6]" />

        <div>
          <button
            type="button"
            onClick={() => setOpenNotes((v) => !v)}
            className="flex w-full items-center justify-between py-1 text-xs font-semibold text-[#1D1C2B]"
          >
            <span>Notas ({activeConversation.notes.length})</span>
            {openNotes ? (
              <ChevronUp className="size-4 text-[#8E8D9A]" />
            ) : (
              <ChevronDown className="size-4 text-[#8E8D9A]" />
            )}
          </button>

          {openNotes && (
            <div className="mt-2 space-y-2">
              {activeConversation.notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl bg-[#F7F8FC] p-3 text-[11px]"
                >
                  <p className="leading-relaxed text-[#464555]">{note.text}</p>
                  <p className="mt-1.5 text-[10px] text-[#9E9DA8]">
                    {note.date}
                  </p>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddNote();
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={newNoteInput}
                  onChange={(e) => setNewNoteInput(e.target.value)}
                  placeholder="Adicionar nota..."
                  className="h-8 flex-1 rounded-lg bg-[#F5F6FA] px-2.5 text-[11px] outline-none"
                />
                <button
                  type="submit"
                  className="flex size-8 items-center justify-center rounded-lg bg-[#1D1C2B] text-white"
                >
                  <Plus className="size-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>

        <hr className="border-[#F0F1F6]" />

        <div>
          <button
            type="button"
            onClick={() => setOpenTags((v) => !v)}
            className="flex w-full items-center justify-between py-1 text-xs font-semibold text-[#1D1C2B]"
          >
            <span className="flex items-center gap-1.5">
              <Tag className="size-3.5 text-[#8B7CFF]" />
              Tags ({activeConversation.context.tags.length})
            </span>
            {openTags ? (
              <ChevronUp className="size-4 text-[#8E8D9A]" />
            ) : (
              <ChevronDown className="size-4 text-[#8E8D9A]" />
            )}
          </button>

          {openTags && (
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {activeConversation.context.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F3F2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#5749C9]"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConversation(activeConversation.id, (conv) => ({
                          ...conv,
                          context: {
                            ...conv.context,
                            tags: conv.context.tags.filter((t) => t !== tag),
                          },
                        }))
                      }
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddTag();
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  placeholder="Nova tag..."
                  className="h-8 flex-1 rounded-lg bg-[#F5F6FA] px-2.5 text-[11px] outline-none"
                />
                <button
                  type="submit"
                  className="flex size-8 items-center justify-center rounded-lg bg-[#1D1C2B] text-white"
                >
                  <Plus className="size-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>

        <hr className="border-[#F0F1F6]" />

        <div>
          <button
            type="button"
            onClick={() => setOpenAIEngine((v) => !v)}
            className="flex w-full items-center justify-between py-1 text-xs font-semibold text-[#1D1C2B]"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="size-3.5 text-[#8B7CFF]" />
              Motor de IA
            </span>
            {openAIEngine ? (
              <ChevronUp className="size-4 text-[#8E8D9A]" />
            ) : (
              <ChevronDown className="size-4 text-[#8E8D9A]" />
            )}
          </button>

          {openAIEngine && (
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "simulator", label: "Simulador", icon: CheckCircle2 },
                  { id: "gemini", label: "Gemini", icon: Sparkles },
                  { id: "ollama", label: "Local", icon: Cpu },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeProvider(item.id)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl p-2 text-[11px] font-semibold transition-colors",
                      provider === item.id
                        ? "bg-[#8B7CFF] text-white"
                        : "bg-[#F5F6FA] text-[#5B5A68] hover:bg-[#ECECF5]"
                    )}
                  >
                    <Icon className="size-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
