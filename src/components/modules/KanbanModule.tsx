"use client";

import { type DragEvent, useMemo, useState } from "react";
import {
  Archive,
  ArrowRight,
  GripVertical,
  MessageSquare,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type KanbanStage } from "@/lib/ai-service";
import {
  type Conversation,
  getAvatarColor,
  getInitials,
  KANBAN_STAGES,
  LOSS_REASONS,
  type LossReason,
  STAGE_BADGE,
} from "@/lib/modules-config";

interface KanbanModuleProps {
  conversations: Conversation[];
  onCreateConversation: () => void;
  onOpenChat: (convId: string) => void;
  onStageChange: (convId: string, stage: KanbanStage) => void;
  onMarkLost: (convId: string, reason: LossReason) => void;
}

export function KanbanModule({
  conversations,
  onCreateConversation,
  onOpenChat,
  onStageChange,
  onMarkLost,
}: KanbanModuleProps) {
  const [selectedTagFilter, setSelectedTagFilter] = useState("Todas");
  const [draggedConvId, setDraggedConvId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<KanbanStage | null>(null);
  const [losingConvId, setLosingConvId] = useState<string | null>(null);

  const activeConversations = useMemo(
    () => conversations.filter((c) => !c.lostReason),
    [conversations]
  );

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    activeConversations.forEach((c) =>
      c.context.tags.forEach((t) => tagSet.add(t))
    );
    return ["Todas", ...Array.from(tagSet)];
  }, [activeConversations]);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, convId: string) => {
    e.dataTransfer.setData("text/plain", convId);
    setDraggedConvId(convId);
  };

  const handleDrop = (
    e: DragEvent<HTMLDivElement>,
    targetStage: KanbanStage
  ) => {
    e.preventDefault();
    const convId = e.dataTransfer.getData("text/plain") || draggedConvId;
    if (convId) onStageChange(convId, targetStage);
    setDraggedConvId(null);
    setDragOverStage(null);
  };

  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-hidden px-6 pb-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTagFilter(tag)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                selectedTagFilter === tag
                  ? "bg-[#1D1C2B] text-white shadow-xs"
                  : "bg-white text-[#6E6D7A] shadow-xs hover:text-[#1D1C2B]"
              )}
            >
              {tag}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onCreateConversation}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#7A6AF5]"
        >
          <Plus className="size-4" />
          Novo Lead
        </button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-x-auto md:grid-cols-2 xl:grid-cols-4">
        {KANBAN_STAGES.map((stage, stageIndex) => {
          const cards = activeConversations.filter((conv) => {
            const matchStage = conv.context.stage === stage;
            const matchTag =
              selectedTagFilter === "Todas" ||
              conv.context.tags.includes(selectedTagFilter);
            return matchStage && matchTag;
          });

          const nextStage = KANBAN_STAGES[stageIndex + 1];
          const isDropTarget = dragOverStage === stage;

          return (
            <div
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={(e) => handleDrop(e, stage)}
              className={cn(
                "flex min-h-0 flex-col rounded-2xl bg-white p-3.5 shadow-xs transition-all",
                isDropTarget && "bg-[#F8F7FF] ring-2 ring-[#8B7CFF]"
              )}
            >
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-semibold",
                    STAGE_BADGE[stage]
                  )}
                >
                  {stage}
                </span>
                <span className="text-xs font-semibold text-[#8E8D9A]">
                  {cards.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto">
                {cards.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E2E4EE] p-5 text-center text-xs text-[#9E9DA8]">
                    Solte um card aqui
                  </div>
                ) : (
                  cards.map((conv) => (
                    <div
                      key={conv.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, conv.id)}
                      onDragEnd={() => {
                        setDraggedConvId(null);
                        setDragOverStage(null);
                      }}
                      className={cn(
                        "cursor-grab rounded-xl bg-[#F7F8FC] p-3.5 transition-all hover:bg-[#F2F1FF] active:cursor-grabbing",
                        draggedConvId === conv.id && "opacity-50"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <GripVertical className="size-3.5 shrink-0 text-[#B8B7C4]" />
                          <div
                            className={cn(
                              "flex size-8 items-center justify-center rounded-full text-[11px] font-bold",
                              getAvatarColor(conv.guestName)
                            )}
                          >
                            {getInitials(conv.guestName)}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#1D1C2B]">
                              {conv.guestName}
                            </p>
                            <p className="text-[10px] text-[#8E8D9A]">
                              {conv.phone}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setLosingConvId(
                              losingConvId === conv.id ? null : conv.id
                            )
                          }
                          title="Arquivar como perdido"
                          className="rounded-full p-1 text-[#9E9DA8] hover:bg-white hover:text-rose-500"
                        >
                          <Archive className="size-3.5" />
                        </button>
                      </div>

                      {losingConvId === conv.id && (
                        <div className="mt-2.5 space-y-1.5 rounded-xl bg-white p-2.5 shadow-xs">
                          <p className="text-[10px] font-bold text-rose-600">
                            Motivo da perda:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {LOSS_REASONS.map((reason) => (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => {
                                  onMarkLost(conv.id, reason);
                                  setLosingConvId(null);
                                }}
                                className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                {reason}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="mt-3 space-y-1 text-[11px] text-[#5B5A68]">
                        <p>
                          <strong className="text-[#1D1C2B]">Datas:</strong>{" "}
                          {conv.context.checkIn
                            ? `${conv.context.checkIn}${
                                conv.context.checkOut
                                  ? ` → ${conv.context.checkOut}`
                                  : ""
                              }`
                            : "A definir"}
                        </p>
                        <p>
                          <strong className="text-[#1D1C2B]">Quarto:</strong>{" "}
                          {conv.context.roomType ?? "A definir"}
                        </p>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {conv.context.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#5B5A68]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[#E6E7F0] pt-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenChat(conv.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5749C9] hover:underline"
                        >
                          <MessageSquare className="size-3" />
                          Abrir Chat
                        </button>

                        {nextStage && (
                          <button
                            type="button"
                            onClick={() => onStageChange(conv.id, nextStage)}
                            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#1D1C2B] shadow-xs hover:bg-[#1D1C2B] hover:text-white"
                          >
                            Avançar
                            <ArrowRight className="size-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
