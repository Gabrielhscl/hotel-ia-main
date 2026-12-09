"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ClipboardList,
  Copy,
  Download,
  Percent,
  Plus,
  Send,
  Trash2,
  Users,
  Wallet,
  Wand2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatBRL,
  type GroupReservation,
  type HotelSettings,
  parseRoomingListText,
} from "@/lib/ai-service";
import { type Conversation } from "@/lib/modules-config";

type GroupRoomFilter = "all" | "pending_pix" | "pending_docs";

interface GroupsModuleProps {
  groups: GroupReservation[];
  activeGroupId: string;
  hotelSettings: HotelSettings;
  activeConversation: Conversation;
  onSelectGroup: (id: string) => void;
  onUpdateGroups: (
    updater: (prev: GroupReservation[]) => GroupReservation[]
  ) => void;
  onSendGroupQuoteToChat: (message: string) => Promise<void>;
  onSendReminderDraftToChat: (draft: string) => void;
  onExportActiveGroupCsv: () => void;
}

export function GroupsModule({
  groups,
  activeGroupId,
  hotelSettings,
  activeConversation,
  onSelectGroup,
  onUpdateGroups,
  onSendGroupQuoteToChat,
  onSendReminderDraftToChat,
  onExportActiveGroupCsv,
}: GroupsModuleProps) {
  const [groupQuantities, setGroupQuantities] = useState<
    Record<string, number>
  >({
    "room-standard": 2,
    "room-luxo": 1,
  });
  const [groupCalcNights, setGroupCalcNights] = useState(3);
  const [groupCalcDiscount, setGroupCalcDiscount] = useState(10);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupLeader, setNewGroupLeader] = useState("");
  const [roomingListInput, setRoomingListInput] = useState("");
  const [groupRoomFilter, setGroupRoomFilter] =
    useState<GroupRoomFilter>("all");
  const [copiedGroupList, setCopiedGroupList] = useState(false);
  const [showRoomingImporter, setShowRoomingImporter] = useState(false);

  const activeGroup = groups.find((g) => g.id === activeGroupId) ?? groups[0];

  const updateActiveGroup = (
    updater: (grp: GroupReservation) => GroupReservation
  ) => {
    if (!activeGroup) return;
    onUpdateGroups((prev) =>
      prev.map((g) => (g.id === activeGroup.id ? updater(g) : g))
    );
  };

  const groupCalcSummary = useMemo(() => {
    const nights = Math.max(1, groupCalcNights);
    let totalRooms = 0;
    let totalCapacity = 0;
    let subtotal = 0;
    const lines: string[] = [];

    hotelSettings.rooms.forEach((room) => {
      const qty = groupQuantities[room.id] ?? 0;
      if (qty > 0) {
        totalRooms += qty;
        totalCapacity += qty * room.maxGuests;
        const lineTotal = qty * room.pricePerNight * nights;
        subtotal += lineTotal;
        lines.push(
          `• ${qty}x ${room.name} (${formatBRL(room.pricePerNight)}/noite × ${nights}d) = ${formatBRL(lineTotal)}`
        );
      }
    });

    const discountValue = (subtotal * Math.max(0, groupCalcDiscount)) / 100;
    const total = Math.max(0, subtotal - discountValue);
    const deposit = (total * hotelSettings.depositPercent) / 100;
    const avgPerRoom = totalRooms > 0 ? total / totalRooms : 0;

    return {
      totalRooms,
      totalCapacity,
      subtotal,
      discountValue,
      total,
      deposit,
      avgPerRoom,
      lines,
    };
  }, [
    hotelSettings.rooms,
    hotelSettings.depositPercent,
    groupQuantities,
    groupCalcNights,
    groupCalcDiscount,
  ]);

  const activeGroupStats = useMemo(() => {
    if (!activeGroup) {
      return {
        paidCount: 0,
        docsCount: 0,
        netTotal: 0,
        grossTotal: 0,
        discountValue: 0,
        paidAmount: 0,
        pendingAmount: 0,
      };
    }

    const paidCount = activeGroup.rooms.filter((r) => r.paid).length;
    const docsCount = activeGroup.rooms.filter((r) => r.docsOk).length;
    const netTotal = activeGroup.rooms.reduce((acc, r) => acc + r.amount, 0);
    const paidAmount = activeGroup.rooms
      .filter((r) => r.paid)
      .reduce((acc, r) => acc + r.amount, 0);
    const pendingAmount = Math.max(0, netTotal - paidAmount);
    const discountFactor =
      1 - Math.min(99, Math.max(0, activeGroup.discountPercent)) / 100;
    const grossTotal =
      activeGroup.discountPercent > 0 ? netTotal / discountFactor : netTotal;
    const discountValue = Math.max(0, grossTotal - netTotal);

    return {
      paidCount,
      docsCount,
      netTotal,
      grossTotal,
      discountValue,
      paidAmount,
      pendingAmount,
    };
  }, [activeGroup]);

  const filteredGroupRooms = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.rooms.filter((room) => {
      if (groupRoomFilter === "pending_pix") return !room.paid;
      if (groupRoomFilter === "pending_docs") return !room.docsOk;
      return true;
    });
  }, [activeGroup, groupRoomFilter]);

  const handleSendQuote = async () => {
    if (groupCalcSummary.totalRooms === 0) return;
    const discountLine =
      groupCalcDiscount > 0
        ? `\n🏷️ Desconto Grupo (${groupCalcDiscount}%): *-${formatBRL(groupCalcSummary.discountValue)}*`
        : "";

    const message = `👥 *Orçamento de Grupo — ${hotelSettings.hotelName}*

🛏️ Distribuição (${groupCalcSummary.totalRooms} quartos • até ${groupCalcSummary.totalCapacity} pessoas • ${groupCalcNights} diárias):
${groupCalcSummary.lines.join("\n")}

💵 Subtotal sem desconto: ${formatBRL(groupCalcSummary.subtotal)}${discountLine}
✅ *Total com desconto: ${formatBRL(groupCalcSummary.total)}*
📲 Sinal para bloqueio (${hotelSettings.depositPercent}%): *${formatBRL(groupCalcSummary.deposit)}*
🔑 Chave Pix: ${hotelSettings.pixKey}

Podemos bloquear esses quartos e receber a lista de nomes (Rooming List)?`;

    await onSendGroupQuoteToChat(message);
  };

  const handleCreateGroup = () => {
    if (groupCalcSummary.totalRooms === 0) return;
    const nights = Math.max(1, groupCalcNights);
    const discountFactor = 1 - Math.max(0, groupCalcDiscount) / 100;
    const createdRooms: GroupReservation["rooms"] = [];

    let counter = 1;
    hotelSettings.rooms.forEach((room) => {
      const qty = groupQuantities[room.id] ?? 0;
      for (let i = 0; i < qty; i++) {
        createdRooms.push({
          id: `gr-${Date.now()}-${counter}`,
          label: `Quarto ${counter}`,
          roomCategory: room.name,
          guests: "A definir",
          docsOk: false,
          paid: false,
          amount: Math.round(room.pricePerNight * nights * discountFactor),
        });
        counter++;
      }
    });

    const newGroup: GroupReservation = {
      id: `grp-${Date.now()}`,
      name: newGroupName.trim() || `Grupo #${groups.length + 1}`,
      leaderName: newGroupLeader.trim() || activeConversation.guestName,
      leaderPhone: activeConversation.phone,
      checkIn: activeConversation.context.checkIn ?? "A definir",
      checkOut: activeConversation.context.checkOut ?? "A definir",
      nights,
      discountPercent: groupCalcDiscount,
      paymentMode: "per_room",
      rooms: createdRooms,
    };

    onUpdateGroups((prev) => [newGroup, ...prev]);
    onSelectGroup(newGroup.id);
    setNewGroupName("");
    setNewGroupLeader("");
  };

  const handleUpdateDiscount = (nextPercent: number) => {
    if (!activeGroup) return;
    const clamped = Math.min(50, Math.max(0, nextPercent));
    const oldFactor =
      1 - Math.min(99, Math.max(0, activeGroup.discountPercent)) / 100;
    const newFactor = 1 - clamped / 100;

    updateActiveGroup((grp) => ({
      ...grp,
      discountPercent: clamped,
      rooms: grp.rooms.map((r) => {
        const gross = oldFactor > 0 ? r.amount / oldFactor : r.amount;
        return { ...r, amount: Math.round(gross * newFactor) };
      }),
    }));
  };

  const handleParseRoomingList = () => {
    if (!roomingListInput.trim() || !activeGroup) return;
    const defaultCat = hotelSettings.rooms[0]?.name ?? "Standard Casal";
    const discountFactor = 1 - Math.max(0, activeGroup.discountPercent) / 100;
    const defaultAmt = Math.round(
      (hotelSettings.rooms[0]?.pricePerNight ?? 320) *
        activeGroup.nights *
        discountFactor
    );
    const parsed = parseRoomingListText(
      roomingListInput,
      defaultCat,
      defaultAmt
    );
    updateActiveGroup((grp) => ({ ...grp, rooms: parsed }));
    setRoomingListInput("");
    setShowRoomingImporter(false);
  };

  const handleAddSingleRoom = () => {
    if (!activeGroup) return;
    const firstRoom = hotelSettings.rooms[0];
    const discountFactor = 1 - Math.max(0, activeGroup.discountPercent) / 100;
    const amount = Math.round(
      (firstRoom?.pricePerNight ?? 320) * activeGroup.nights * discountFactor
    );
    updateActiveGroup((grp) => ({
      ...grp,
      rooms: [
        ...grp.rooms,
        {
          id: `gr-${Date.now()}`,
          label: `Quarto ${grp.rooms.length + 1}`,
          roomCategory: firstRoom?.name ?? "Standard Casal",
          guests: "A definir",
          docsOk: false,
          paid: false,
          amount,
        },
      ],
    }));
  };

  const handleUpdateRoomCategory = (roomId: string, categoryName: string) => {
    if (!activeGroup) return;
    const found = hotelSettings.rooms.find((r) => r.name === categoryName);
    const discountFactor = 1 - Math.max(0, activeGroup.discountPercent) / 100;
    const newAmount = found
      ? Math.round(found.pricePerNight * activeGroup.nights * discountFactor)
      : undefined;

    updateActiveGroup((grp) => ({
      ...grp,
      rooms: grp.rooms.map((r) =>
        r.id === roomId
          ? { ...r, roomCategory: categoryName, amount: newAmount ?? r.amount }
          : r
      ),
    }));
  };

  const handleCopyList = async () => {
    if (!activeGroup) return;
    const lines = activeGroup.rooms.map(
      (r) =>
        `${r.label} (${r.roomCategory}) — ${r.guests} | ${formatBRL(r.amount)} | CPF: ${r.docsOk ? "OK" : "Pendente"} | Pix: ${r.paid ? "Pago" : "Pendente"}`
    );
    const text = `ROOMING LIST — ${activeGroup.name}\nLíder: ${activeGroup.leaderName} (${activeGroup.leaderPhone})\nPeríodo: ${activeGroup.checkIn} a ${activeGroup.checkOut} (${activeGroup.nights} diárias)\nDesconto: ${activeGroup.discountPercent}% (-${formatBRL(activeGroupStats.discountValue)})\nTotal: ${formatBRL(activeGroupStats.netTotal)}\n\n${lines.join("\n")}`;
    await navigator.clipboard.writeText(text);
    setCopiedGroupList(true);
    setTimeout(() => setCopiedGroupList(false), 2000);
  };

  const handleSendPendingReminder = () => {
    if (!activeGroup) return;
    const missingPix = activeGroup.rooms.filter((r) => !r.paid);
    const missingDocs = activeGroup.rooms.filter((r) => !r.docsOk);

    if (missingPix.length === 0 && missingDocs.length === 0) {
      onSendReminderDraftToChat(
        `Olá, ${activeGroup.leaderName}! Tudo certo com o grupo *${activeGroup.name}* — todos os quartos já estão pagos e com documentos conferidos. Aguardamos vocês!`
      );
      return;
    }

    const parts: string[] = [
      `Olá, ${activeGroup.leaderName}! Passando um resumo rápido das pendências do grupo *${activeGroup.name}* (${activeGroup.checkIn} a ${activeGroup.checkOut}):`,
    ];

    if (missingDocs.length > 0) {
      parts.push(
        `\n📄 *Falta enviar CPF/Documento:*\n${missingDocs
          .map((r) => `• ${r.label}: ${r.guests}`)
          .join("\n")}`
      );
    }

    if (missingPix.length > 0) {
      parts.push(
        `\n💳 *Aguardando comprovante Pix (restante ${formatBRL(activeGroupStats.pendingAmount)}):*\n${missingPix
          .map((r) => `• ${r.label} (${r.guests}) — ${formatBRL(r.amount)}`)
          .join("\n")}\n🔑 Chave Pix: ${hotelSettings.pixKey}`
      );
    }

    onSendReminderDraftToChat(parts.join("\n"));
  };

  return (
    <main className="flex flex-1 justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
        {/* Coluna Esquerda: Cotação Multi-Quartos */}
        <div className="flex flex-col space-y-4 rounded-3xl bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
              <Users className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Cotação Multi-Quartos
              </h2>
              <p className="text-[11px] text-[#8E8D9A]">
                Simule o desconto em R$ e envie no chat
              </p>
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl bg-[#F7F8FC] p-4">
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Nome do grupo (ex.: Casamento Ana)"
              className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
            />
            <input
              type="text"
              value={newGroupLeader}
              onChange={(e) => setNewGroupLeader(e.target.value)}
              placeholder="Líder / Empresa responsável"
              className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
            />

            <div className="space-y-2 pt-1">
              {hotelSettings.rooms.map((room) => {
                const qty = groupQuantities[room.id] ?? 0;
                return (
                  <div
                    key={room.id}
                    className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-semibold text-[#1D1C2B]">
                        {room.name}
                      </p>
                      <p className="text-[10px] text-[#8E8D9A]">
                        {formatBRL(room.pricePerNight)}/noite • até{" "}
                        {room.maxGuests}p
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setGroupQuantities((p) => ({
                            ...p,
                            [room.id]: Math.max(0, qty - 1),
                          }))
                        }
                        className="flex size-6 items-center justify-center rounded-lg bg-[#F5F6FA] font-bold hover:bg-[#ECECF5]"
                      >
                        -
                      </button>
                      <span className="w-5 text-center font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setGroupQuantities((p) => ({
                            ...p,
                            [room.id]: qty + 1,
                          }))
                        }
                        className="flex size-6 items-center justify-center rounded-lg bg-[#F3F2FF] font-bold text-[#5749C9] hover:bg-[#E6E3FF]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#8E8D9A]">
                  Diárias
                </label>
                <input
                  type="number"
                  min={1}
                  value={groupCalcNights}
                  onChange={(e) =>
                    setGroupCalcNights(Math.max(1, Number(e.target.value)))
                  }
                  className="h-8 w-full rounded-xl bg-white px-2.5 text-xs font-semibold outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#8E8D9A]">
                  Desconto Grupo (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={groupCalcDiscount}
                  onChange={(e) =>
                    setGroupCalcDiscount(
                      Math.min(50, Math.max(0, Number(e.target.value)))
                    )
                  }
                  className="h-8 w-full rounded-xl bg-white px-2.5 text-xs font-semibold outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-[#8E8D9A]">
                Atalhos:
              </span>
              {[0, 5, 10, 15, 20].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setGroupCalcDiscount(pct)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors",
                    groupCalcDiscount === pct
                      ? "bg-[#8B7CFF] text-white"
                      : "bg-white text-[#5B5A68] hover:bg-[#ECEBFF]"
                  )}
                >
                  {pct}%
                </button>
              ))}
            </div>

            <div className="space-y-1.5 rounded-xl bg-white p-3.5 text-xs">
              <div className="flex justify-between text-[#8E8D9A]">
                <span>
                  Pacote ({groupCalcSummary.totalRooms} qtos • até{" "}
                  {groupCalcSummary.totalCapacity}p)
                </span>
                <span className="font-medium text-[#1D1C2B]">
                  {formatBRL(groupCalcSummary.subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-700">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Percent className="size-3" />
                  Desconto ({groupCalcDiscount}%)
                </span>
                <span className="font-bold">
                  -{formatBRL(groupCalcSummary.discountValue)}
                </span>
              </div>

              <div className="flex justify-between border-t border-[#F0F1F6] pt-2 text-sm">
                <span className="font-semibold text-[#1D1C2B]">
                  Total Líquido
                </span>
                <span className="font-bold text-[#1D1C2B]">
                  {formatBRL(groupCalcSummary.total)}
                </span>
              </div>

              <div className="flex justify-between text-[11px] text-[#8E8D9A]">
                <span>Média por quarto</span>
                <span className="font-semibold text-[#5B5A68]">
                  {formatBRL(groupCalcSummary.avgPerRoom)}
                </span>
              </div>

              <div className="flex justify-between text-[11px] text-[#8E8D9A]">
                <span>Sinal Pix ({hotelSettings.depositPercent}%)</span>
                <span className="font-bold text-[#5749C9]">
                  {formatBRL(groupCalcSummary.deposit)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={groupCalcSummary.totalRooms === 0}
              onClick={() => void handleSendQuote()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#8B7CFF] py-2.5 text-xs font-semibold text-white hover:bg-[#7A6AF5] disabled:opacity-40"
            >
              <Send className="size-3.5" />
              Enviar Orçamento no Chat Ativo
            </button>
            <button
              type="button"
              disabled={groupCalcSummary.totalRooms === 0}
              onClick={handleCreateGroup}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1D1C2B] py-2.5 text-xs font-semibold text-white hover:bg-[#2E2C42] disabled:opacity-40"
            >
              <Plus className="size-3.5" />
              Salvar Novo Grupo &amp; Abrir Rooming List
            </button>
          </div>
        </div>

        {/* Coluna Direita: Painel do Grupo Ativo */}
        <div className="flex flex-col space-y-4 rounded-3xl bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {groups.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => {
                    onSelectGroup(grp.id);
                    setGroupRoomFilter("all");
                  }}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                    activeGroup?.id === grp.id
                      ? "bg-[#1D1C2B] text-white"
                      : "bg-[#F5F6FA] text-[#5B5A68] hover:bg-[#ECECF5]"
                  )}
                >
                  {grp.name} ({grp.rooms.length} qtos)
                </button>
              ))}
            </div>

            {activeGroup && groups.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  onUpdateGroups((prev) => {
                    const next = prev.filter((g) => g.id !== activeGroup.id);
                    if (next[0]) onSelectGroup(next[0].id);
                    return next;
                  });
                }}
                className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-100"
              >
                <Trash2 className="size-3" />
                Excluir grupo
              </button>
            )}
          </div>

          {activeGroup && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-[#F7F8FC] p-3.5">
                  <span className="text-[10px] font-semibold uppercase text-[#8E8D9A]">
                    Total Líquido
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#1D1C2B]">
                    {formatBRL(activeGroupStats.netTotal)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#8E8D9A]">
                    Bruto: {formatBRL(activeGroupStats.grossTotal)}
                  </p>
                </div>

                <div className="rounded-2xl bg-emerald-50/80 p-3.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-semibold uppercase text-emerald-700">
                      Desconto
                    </span>
                    <div className="flex items-center rounded-md bg-white px-1.5 py-0.5">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={activeGroup.discountPercent}
                        onChange={(e) =>
                          handleUpdateDiscount(Number(e.target.value))
                        }
                        className="w-8 text-right text-[10px] font-bold text-emerald-700 outline-none"
                      />
                      <span className="text-[10px] font-bold text-emerald-700">
                        %
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-sm font-bold text-emerald-700">
                    -{formatBRL(activeGroupStats.discountValue)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-emerald-600">
                    Recalcula quartos
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F3F2FF] p-3.5">
                  <span className="text-[10px] font-semibold uppercase text-[#5749C9]">
                    Pix Recebido
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#5749C9]">
                    {formatBRL(activeGroupStats.paidAmount)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#6E6D7A]">
                    {activeGroupStats.paidCount}/{activeGroup.rooms.length}{" "}
                    quartos pagos
                  </p>
                </div>

                <div className="rounded-2xl bg-amber-50/80 p-3.5">
                  <span className="text-[10px] font-semibold uppercase text-amber-700">
                    Falta Receber
                  </span>
                  <p className="mt-1 text-sm font-bold text-amber-700">
                    {formatBRL(activeGroupStats.pendingAmount)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-amber-600">
                    {activeGroup.rooms.length - activeGroupStats.docsCount}{" "}
                    CPF(s) pendente(s)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F8FC] p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#1D1C2B]">
                    {activeGroup.leaderName}
                  </span>
                  <span className="text-[#8E8D9A]">•</span>
                  <span className="text-[#5B5A68]">
                    {activeGroup.checkIn} → {activeGroup.checkOut} (
                    {activeGroup.nights}d)
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      updateActiveGroup((grp) => ({
                        ...grp,
                        paymentMode:
                          grp.paymentMode === "per_room"
                            ? "single"
                            : "per_room",
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#5749C9] shadow-xs"
                  >
                    <Wallet className="size-3" />
                    {activeGroup.paymentMode === "per_room"
                      ? "Pgto: Por Quarto"
                      : "Pgto: Único (Líder)"}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowRoomingImporter((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1D1C2B] shadow-xs hover:bg-[#ECEBFF]"
                  >
                    <ClipboardList className="size-3.5 text-[#8B7CFF]" />
                    Importar Lista
                  </button>

                  <button
                    type="button"
                    onClick={onExportActiveGroupCsv}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1D1C2B] shadow-xs hover:bg-[#ECEBFF]"
                  >
                    <Download className="size-3.5 text-[#8B7CFF]" />
                    CSV
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyList()}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1D1C2B] shadow-xs hover:bg-[#ECEBFF]"
                  >
                    {copiedGroupList ? (
                      <Check className="size-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="size-3.5 text-[#8B7CFF]" />
                    )}
                    {copiedGroupList ? "Copiado!" : "Copiar"}
                  </button>

                  <button
                    type="button"
                    onClick={handleSendPendingReminder}
                    className="inline-flex items-center gap-1 rounded-full bg-[#8B7CFF] px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:bg-[#7A6AF5]"
                  >
                    <Send className="size-3" />
                    Cobrar Pendências
                  </button>
                </div>
              </div>

              {showRoomingImporter && (
                <div className="space-y-2 rounded-2xl border border-dashed border-[#8B7CFF]/40 bg-[#F3F2FF]/40 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D1C2B]">
                      <ClipboardList className="size-4 text-[#8B7CFF]" />
                      Cole a lista bagunçada do WhatsApp (1 quarto por linha)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowRoomingImporter(false)}
                      className="text-[#8E8D9A] hover:text-[#1D1C2B]"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={roomingListInput}
                    onChange={(e) => setRoomingListInput(e.target.value)}
                    placeholder={
                      "Quarto 1: João Silva e Maria Souza (CPF 123.456.789-00)\nQuarto 2: Pedro Henrique e Lucas Lima"
                    }
                    className="w-full rounded-xl bg-white p-2.5 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
                  />
                  <button
                    type="button"
                    disabled={!roomingListInput.trim()}
                    onClick={handleParseRoomingList}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1D1C2B] px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2E2C42] disabled:opacity-40"
                  >
                    <Wand2 className="size-3.5" />
                    Organizar Lista por Quarto
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      {
                        id: "all",
                        label: `Todos (${activeGroup.rooms.length})`,
                      },
                      {
                        id: "pending_pix",
                        label: `Falta Pix (${
                          activeGroup.rooms.length - activeGroupStats.paidCount
                        })`,
                      },
                      {
                        id: "pending_docs",
                        label: `Falta CPF (${
                          activeGroup.rooms.length - activeGroupStats.docsCount
                        })`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setGroupRoomFilter(f.id)}
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                        groupRoomFilter === f.id
                          ? "bg-[#1D1C2B] text-white"
                          : "bg-[#F5F6FA] text-[#5B5A68] hover:bg-[#ECECF5]"
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {activeGroupStats.paidCount < activeGroup.rooms.length && (
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveGroup((grp) => ({
                          ...grp,
                          rooms: grp.rooms.map((r) => ({ ...r, paid: true })),
                        }))
                      }
                      className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      Marcar todos pagos
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleAddSingleRoom}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F3F2FF] px-3 py-1 text-[11px] font-semibold text-[#5749C9] hover:bg-[#E6E3FF]"
                  >
                    <Plus className="size-3" />
                    Adicionar Quarto
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {filteredGroupRooms.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#E2E4EE] p-6 text-center text-xs text-[#8E8D9A]">
                    Nenhuma pendência neste filtro. Tudo em dia!
                  </div>
                ) : (
                  filteredGroupRooms.map((room) => (
                    <div
                      key={room.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F7F8FC] p-3.5"
                    >
                      <div className="min-w-[200px] flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#1D1C2B]">
                            {room.label}
                          </span>
                          <select
                            value={room.roomCategory}
                            onChange={(e) =>
                              handleUpdateRoomCategory(room.id, e.target.value)
                            }
                            className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5749C9] outline-none"
                          >
                            {hotelSettings.rooms.map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                          <span className="text-[11px] font-bold text-[#1D1C2B]">
                            {formatBRL(room.amount)}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={room.guests}
                          onChange={(e) =>
                            updateActiveGroup((grp) => ({
                              ...grp,
                              rooms: grp.rooms.map((r) =>
                                r.id === room.id
                                  ? { ...r, guests: e.target.value }
                                  : r
                              ),
                            }))
                          }
                          placeholder="Nomes dos hóspedes..."
                          className="h-7 w-full rounded-lg bg-white/80 px-2.5 text-xs text-[#464555] outline-none focus:bg-white focus:ring-2 focus:ring-[#8B7CFF]/30"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveGroup((grp) => ({
                              ...grp,
                              rooms: grp.rooms.map((r) =>
                                r.id === room.id
                                  ? { ...r, docsOk: !r.docsOk }
                                  : r
                              ),
                            }))
                          }
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                            room.docsOk
                              ? "bg-[#8B7CFF] text-white"
                              : "bg-white text-[#6E6D7A] hover:bg-[#ECEBFF]"
                          )}
                        >
                          {room.docsOk ? "CPF OK" : "Falta CPF"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateActiveGroup((grp) => ({
                              ...grp,
                              rooms: grp.rooms.map((r) =>
                                r.id === room.id ? { ...r, paid: !r.paid } : r
                              ),
                            }))
                          }
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                            room.paid
                              ? "bg-emerald-600 text-white"
                              : "bg-white text-[#6E6D7A] hover:bg-emerald-50"
                          )}
                        >
                          {room.paid ? "Pix Pago" : "Aguardando Pix"}
                        </button>

                        {activeGroup.rooms.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveGroup((grp) => ({
                                ...grp,
                                rooms: grp.rooms.filter(
                                  (r) => r.id !== room.id
                                ),
                              }))
                            }
                            title="Remover quarto do grupo"
                            className="flex size-7 items-center justify-center rounded-full bg-white text-[#9E9DA8] hover:text-rose-500"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
