"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BedDouble,
  Bot,
  CheckSquare,
  ClipboardCheck,
  Download,
  MessageSquare,
  Package,
  Plus,
  QrCode,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  Upload,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type AIProvider,
  formatBRL,
  getNowTime,
  type GroupReservation,
  type HotelSettings,
} from "@/lib/ai-service";
import {
  type Conversation,
  type EnabledModulesMap,
  KANBAN_STAGES,
  type ModuleId,
  MODULES_CATALOG,
  type ShiftNote,
} from "@/lib/modules-config";

interface DashboardModuleProps {
  conversations: Conversation[];
  groups: GroupReservation[];
  shiftNotes: ShiftNote[];
  hotelSettings: HotelSettings;
  provider: AIProvider;
  whatsappStatus: "disconnected" | "qr_ready" | "connected";
  enabledModules: EnabledModulesMap;
  backupMessage: string | null;
  onToggleModule: (id: ModuleId) => void;
  onOpenKanban: () => void;
  onOpenChat: (convId: string) => void;
  onSendFollowUpToChat: (convId: string) => void;
  onOpenGroups: () => void;
  onOpenWhatsApp: () => void;
  onUpdateShiftNotes: (updater: (prev: ShiftNote[]) => ShiftNote[]) => void;
  onExportLeadsCsv: () => void;
  onExportActiveGroupCsv: () => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file?: File | null) => void;
}

export function DashboardModule({
  conversations,
  groups,
  shiftNotes,
  hotelSettings,
  provider,
  whatsappStatus,
  enabledModules,
  backupMessage,
  onToggleModule,
  onOpenKanban,
  onOpenChat,
  onSendFollowUpToChat,
  onOpenGroups,
  onOpenWhatsApp,
  onUpdateShiftNotes,
  onExportLeadsCsv,
  onExportActiveGroupCsv,
  onExportBackupJson,
  onImportBackupJson,
}: DashboardModuleProps) {
  const [newShiftNote, setNewShiftNote] = useState("");
  const [hideDoneNotes, setHideDoneNotes] = useState(false);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => {
    const activeConvs = conversations.filter((c) => !c.lostReason);
    const lostConvs = conversations.filter((c) => Boolean(c.lostReason));
    const totalLeads = activeConvs.length;
    const confirmedCount = activeConvs.filter(
      (c) => c.context.stage === "Reserva Confirmada"
    ).length;
    const waitingPixLeads = activeConvs.filter(
      (c) => c.context.stage === "Aguardando Pagamento"
    );
    const followUpLeads = activeConvs.filter(
      (c) => c.context.stage === "Cotação Enviada"
    );
    const pixReceiptAlerts = activeConvs.filter((c) =>
      Boolean(c.pixReceiptAlert)
    );
    const aiAutoCount = activeConvs.filter((c) => c.aiEnabled).length;
    const automationRate =
      totalLeads > 0 ? Math.round((aiAutoCount / totalLeads) * 100) : 0;
    const conversionRate =
      totalLeads > 0 ? Math.round((confirmedCount / totalLeads) * 100) : 0;

    let groupRevenueTotal = 0;
    let groupRevenuePaid = 0;
    let groupRoomsTotal = 0;
    let groupRoomsPaid = 0;
    let groupDocsPending = 0;

    groups.forEach((g) => {
      g.rooms.forEach((r) => {
        groupRoomsTotal += 1;
        groupRevenueTotal += r.amount;
        if (r.paid) {
          groupRoomsPaid += 1;
          groupRevenuePaid += r.amount;
        }
        if (!r.docsOk) groupDocsPending += 1;
      });
    });

    const totalPhysicalRooms = hotelSettings.rooms
      .filter((r) => r.active !== false)
      .reduce((acc, r) => acc + (r.totalUnits ?? 1), 0);

    const activeModulesCount = Object.values(enabledModules).filter(Boolean).length;
    const monthlyPlanTotal = MODULES_CATALOG.reduce(
      (acc, mod) => acc + (enabledModules[mod.id] ? mod.monthlyPrice : 0),
      0
    );

    const lossByReason: Record<string, number> = {};
    lostConvs.forEach((c) => {
      const key = c.lostReason || "Outro";
      lossByReason[key] = (lossByReason[key] ?? 0) + 1;
    });

    const stageCounts = KANBAN_STAGES.map((stage) => ({
      stage,
      count: activeConvs.filter((c) => c.context.stage === stage).length,
    }));

    return {
      totalLeads,
      lostCount: lostConvs.length,
      lossByReason,
      confirmedCount,
      waitingPixLeads,
      followUpLeads,
      pixReceiptAlerts,
      automationRate,
      conversionRate,
      groupRevenuePaid,
      groupRevenuePending: Math.max(0, groupRevenueTotal - groupRevenuePaid),
      groupRoomsTotal,
      groupRoomsPaid,
      groupDocsPending,
      totalPhysicalRooms,
      activeModulesCount,
      monthlyPlanTotal,
      stageCounts,
    };
  }, [conversations, groups, hotelSettings.rooms, enabledModules]);

  const visibleShiftNotes = useMemo(
    () => (hideDoneNotes ? shiftNotes.filter((n) => !n.done) : shiftNotes),
    [shiftNotes, hideDoneNotes]
  );

  const openShiftNotesCount = shiftNotes.filter((n) => !n.done).length;

  const handleAddShiftNote = () => {
    const text = newShiftNote.trim();
    if (!text) return;
    onUpdateShiftNotes((prev) => [
      {
        id: `sn-${Date.now()}`,
        text,
        done: false,
        createdAt: `Hoje • ${getNowTime()}`,
      },
      ...prev,
    ]);
    setNewShiftNote("");
  };

  return (
    <main className="flex-1 overflow-y-auto px-6 pb-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* KPIs principais */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8E8D9A]">
                Leads Ativos
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-[#F3F2FF] text-[#6C5CE7]">
                <MessageSquare className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1D1C2B]">
              {stats.totalLeads}
            </p>
            <p className="mt-1 text-[11px] text-[#6E6D7A]">
              {stats.waitingPixLeads.length} aguardando Pix •{" "}
              {stats.automationRate}% IA Auto
            </p>
          </div>

          <div className="rounded-3xl bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8E8D9A]">
                Taxa de Conversão
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <TrendingUp className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-emerald-600">
              {stats.conversionRate}%
            </p>
            <p className="mt-1 text-[11px] text-[#6E6D7A]">
              {stats.confirmedCount} confirmada(s) • {stats.lostCount}{" "}
              perdido(s)
            </p>
          </div>

          <div className="rounded-3xl bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8E8D9A]">
                Grupos (Pix Recebido)
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Users className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1D1C2B]">
              {formatBRL(stats.groupRevenuePaid)}
            </p>
            <p className="mt-1 text-[11px] text-amber-600">
              Falta receber: {formatBRL(stats.groupRevenuePending)}
            </p>
          </div>

          <div className="rounded-3xl bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8E8D9A]">
                Inventário &amp; Canais
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <BedDouble className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1D1C2B]">
              {stats.totalPhysicalRooms} un.
            </p>
            <div className="mt-1 flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#5749C9]">
                <Bot className="size-3" />
                {provider === "gemini"
                  ? "Gemini"
                  : provider === "ollama"
                    ? "Local"
                    : "Simulador"}
              </span>
              <span className="text-[#B8B7C4]">•</span>
              <button
                type="button"
                onClick={onOpenWhatsApp}
                className={cn(
                  "inline-flex items-center gap-1 font-semibold hover:underline",
                  whatsappStatus === "connected"
                    ? "text-emerald-600"
                    : "text-[#8E8D9A]"
                )}
              >
                <QrCode className="size-3" />
                {whatsappStatus === "connected" ? "WA Online" : "WA Offline"}
              </button>
            </div>
          </div>
        </div>

        {/* Central de Ações Urgentes + Follow-up */}
        <div className="rounded-3xl bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-500" />
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Ações Urgentes &amp; Régua de Follow-up
              </h2>
            </div>
            <span className="text-[11px] font-medium text-[#8E8D9A]">
              1 clique para agir
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {stats.pixReceiptAlerts.slice(0, 1).map((lead) => (
              <button
                key={`pix-${lead.id}`}
                type="button"
                onClick={() => onOpenChat(lead.id)}
                className="flex items-center justify-between rounded-2xl bg-emerald-50 p-3.5 text-left transition-colors hover:bg-emerald-100/70"
              >
                <div className="min-w-0 pr-2">
                  <span className="text-[10px] font-bold uppercase text-emerald-700">
                    Comprovante Pix Recebido
                  </span>
                  <p className="truncate text-xs font-bold text-[#1D1C2B]">
                    {lead.guestName}
                  </p>
                  <p className="truncate text-[11px] text-emerald-700">
                    Conferir e enviar voucher
                  </p>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-emerald-700" />
              </button>
            ))}

            {stats.followUpLeads.slice(0, 1).map((lead) => (
              <button
                key={`fup-${lead.id}`}
                type="button"
                onClick={() => onSendFollowUpToChat(lead.id)}
                className="flex items-center justify-between rounded-2xl bg-[#F3F2FF] p-3.5 text-left transition-colors hover:bg-[#EAE7FF]"
              >
                <div className="min-w-0 pr-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#5749C9]">
                    <Sparkles className="size-3" />
                    Follow-up de Cotação
                  </span>
                  <p className="truncate text-xs font-bold text-[#1D1C2B]">
                    {lead.guestName}
                  </p>
                  <p className="truncate text-[11px] text-[#5B5A68]">
                    Enviar lembrete pronto no chat
                  </p>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-[#5749C9]" />
              </button>
            ))}

            {enabledModules.groups &&
              (stats.groupRevenuePending > 0 || stats.groupDocsPending > 0) && (
                <button
                  type="button"
                  onClick={onOpenGroups}
                  className="flex items-center justify-between rounded-2xl bg-sky-50/80 p-3.5 text-left transition-colors hover:bg-sky-50"
                >
                  <div className="min-w-0 pr-2">
                    <span className="text-[10px] font-bold uppercase text-sky-700">
                      Pendência em Grupos
                    </span>
                    <p className="truncate text-xs font-bold text-[#1D1C2B]">
                      {stats.groupRoomsTotal - stats.groupRoomsPaid} qto(s) sem
                      Pix • {stats.groupDocsPending} CPF(s)
                    </p>
                    <p className="truncate text-[11px] text-[#5B5A68]">
                      Restante: {formatBRL(stats.groupRevenuePending)}
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 text-sky-700" />
                </button>
              )}
          </div>
        </div>

        {/* Funil + Módulos (Precificação SaaS) + Plantão */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_390px]">
          <div className="space-y-5">
            <div className="rounded-3xl bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1D1C2B]">
                    Funil de Reservas &amp; Motivos de Perda
                  </h2>
                  <p className="text-xs text-[#8E8D9A]">
                    Acompanhamento em tempo real
                  </p>
                </div>
                {enabledModules.kanban && (
                  <button
                    type="button"
                    onClick={onOpenKanban}
                    className="rounded-full bg-[#F3F2FF] px-3.5 py-1.5 text-xs font-semibold text-[#5749C9] hover:bg-[#E6E3FF]"
                  >
                    Abrir Kanban
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {stats.stageCounts.map(({ stage, count }) => {
                  const pct =
                    stats.totalLeads > 0
                      ? Math.round((count / stats.totalLeads) * 100)
                      : 0;
                  return (
                    <div key={stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1D1C2B]">
                          {stage}
                        </span>
                        <span className="text-[#6E6D7A]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F6FA]">
                        <div
                          className="h-full rounded-full bg-[#8B7CFF] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {stats.lostCount > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#F0F1F6] pt-3">
                  <span className="text-[11px] font-semibold text-rose-600">
                    Motivos de perda:
                  </span>
                  {Object.entries(stats.lossByReason).map(([reason, count]) => (
                    <span
                      key={reason}
                      className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-semibold text-rose-700"
                    >
                      {reason}: {count}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Módulos Contratados + Simulador de Preço Mensal */}
            <div className="rounded-3xl bg-white p-6 shadow-xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
                    <Package className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#1D1C2B]">
                      Módulos Contratados ({stats.activeModulesCount}/
                      {MODULES_CATALOG.length})
                    </h2>
                    <p className="text-xs text-[#8E8D9A]">
                      Monte o plano ideal cobrando por módulo
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#1D1C2B] px-4 py-2 text-right text-white">
                  <span className="block text-[9px] uppercase text-white/60">
                    Valor do Plano
                  </span>
                  <span className="text-sm font-bold">
                    {formatBRL(stats.monthlyPlanTotal)}/mês
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {MODULES_CATALOG.map((mod) => {
                  const active = enabledModules[mod.id];
                  return (
                    <div
                      key={mod.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-colors",
                        active ? "bg-[#F7F8FC]" : "bg-[#FAFAFC] opacity-65"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-bold text-[#1D1C2B]">
                            {mod.label}
                          </p>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-semibold text-[#5749C9]">
                            {mod.monthlyPrice > 0
                              ? formatBRL(mod.monthlyPrice)
                              : "Incluso"}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[10px] text-[#6E6D7A]">
                          {mod.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={mod.required}
                        onClick={() => onToggleModule(mod.id)}
                        className={cn(
                          "h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors disabled:opacity-50",
                          active ? "bg-[#8B7CFF]" : "bg-zinc-300"
                        )}
                      >
                        <span
                          className={cn(
                            "block size-5 rounded-full bg-white shadow-xs transition-transform",
                            active ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Exportação & Backup */}
            <div className="rounded-3xl bg-white p-6 shadow-xs">
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Relatórios &amp; Backup Local
              </h2>
              {backupMessage && (
                <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  {backupMessage}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onExportLeadsCsv}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1D1C2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E2C42]"
                >
                  <Download className="size-3.5" />
                  Leads (CSV)
                </button>
                {enabledModules.groups && (
                  <button
                    type="button"
                    onClick={onExportActiveGroupCsv}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F2FF] px-4 py-2 text-xs font-semibold text-[#5749C9] hover:bg-[#E6E3FF]"
                  >
                    <Download className="size-3.5" />
                    Grupo Ativo (CSV)
                  </button>
                )}
                <button
                  type="button"
                  onClick={onExportBackupJson}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6FA] px-4 py-2 text-xs font-semibold text-[#1D1C2B] hover:bg-[#ECECF5]"
                >
                  <Download className="size-3.5" />
                  Backup JSON
                </button>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => onImportBackupJson(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6FA] px-4 py-2 text-xs font-semibold text-[#1D1C2B] hover:bg-[#ECECF5]"
                >
                  <Upload className="size-3.5" />
                  Restaurar
                </button>
              </div>
            </div>
          </div>

          {/* Passagem de Plantão */}
          <div className="flex flex-col rounded-3xl bg-white p-6 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
                  <ClipboardCheck className="size-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#1D1C2B]">
                    Passagem de Plantão ({openShiftNotesCount})
                  </h2>
                  <p className="text-[11px] text-[#8E8D9A]">
                    Avisos para o próximo turno
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHideDoneNotes((v) => !v)}
                className="rounded-full bg-[#F5F6FA] px-2.5 py-1 text-[10px] font-semibold text-[#5B5A68]"
              >
                {hideDoneNotes ? "Mostrar tudo" : "Só pendentes"}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddShiftNote();
              }}
              className="mb-3 flex gap-1.5"
            >
              <input
                type="text"
                value={newShiftNote}
                onChange={(e) => setNewShiftNote(e.target.value)}
                placeholder="Ex.: Apto 205 pediu late check-out..."
                className="h-9 flex-1 rounded-xl bg-[#F5F6FA] px-3 text-xs outline-none"
              />
              <button
                type="submit"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#8B7CFF] text-white"
              >
                <Plus className="size-4" />
              </button>
            </form>

            <div className="flex-1 space-y-2 overflow-y-auto">
              {visibleShiftNotes.map((note) => (
                <div
                  key={note.id}
                  className="flex items-start justify-between gap-2 rounded-2xl bg-[#F7F8FC] p-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateShiftNotes((prev) =>
                        prev.map((n) =>
                          n.id === note.id ? { ...n, done: !n.done } : n
                        )
                      )
                    }
                    className="flex flex-1 items-start gap-2 text-left"
                  >
                    {note.done ? (
                      <CheckSquare className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Square className="mt-0.5 size-4 shrink-0 text-[#8E8D9A]" />
                    )}
                    <div>
                      <p
                        className={cn(
                          "text-xs leading-relaxed",
                          note.done
                            ? "text-[#9E9DA8] line-through"
                            : "text-[#1D1C2B]"
                        )}
                      >
                        {note.text}
                      </p>
                      <p className="mt-1 text-[10px] text-[#9E9DA8]">
                        {note.createdAt}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateShiftNotes((prev) =>
                        prev.filter((n) => n.id !== note.id)
                      )
                    }
                    className="text-[#9E9DA8] hover:text-rose-500"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
