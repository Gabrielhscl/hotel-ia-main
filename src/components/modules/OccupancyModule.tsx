"use client";

import { useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { type HotelSettings } from "@/lib/ai-service";
import { type OccupancyMap } from "@/lib/modules-config";

interface OccupancyModuleProps {
  hotelSettings: HotelSettings;
  occupancy: OccupancyMap;
  onUpdateOccupancy: (updater: (prev: OccupancyMap) => OccupancyMap) => void;
}

function formatDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function OccupancyModule({
  hotelSettings,
  occupancy,
  onUpdateOccupancy,
}: OccupancyModuleProps) {
  const [dayOffset, setDayOffset] = useState(0);

  const days = useMemo(() => {
    const list: Date[] = [];
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    base.setDate(base.getDate() + dayOffset);
    for (let i = 0; i < 10; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      list.push(d);
    }
    return list;
  }, [dayOffset]);

  const activeRooms = hotelSettings.rooms.filter((r) => r.active !== false);

  const adjustUnits = (roomId: string, dateKey: string, delta: number, max: number) => {
    const key = `${roomId}:${dateKey}`;
    onUpdateOccupancy((prev) => {
      const current = prev[key] ?? 0;
      const next = Math.min(max, Math.max(0, current + delta));
      return { ...prev, [key]: next };
    });
  };

  return (
    <main className="flex-1 overflow-y-auto px-6 pb-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
              <Calendar className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Grade de Disponibilidade (10 dias)
              </h2>
              <p className="text-xs text-[#8E8D9A]">
                Clique nos botões + / - para ajustar unidades ocupadas por dia.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDayOffset((d) => d - 7)}
              className="flex size-8 items-center justify-center rounded-full bg-[#F5F6FA] text-[#1D1C2B] hover:bg-[#ECECF5]"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setDayOffset(0)}
              className="rounded-full bg-[#F3F2FF] px-3 py-1.5 text-xs font-semibold text-[#5749C9]"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setDayOffset((d) => d + 7)}
              className="flex size-8 items-center justify-center rounded-full bg-[#F5F6FA] text-[#1D1C2B] hover:bg-[#ECECF5]"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-3xl bg-white p-5 shadow-xs">
          <table className="w-full min-w-[780px] border-separate border-spacing-2 text-xs">
            <thead>
              <tr>
                <th className="w-48 text-left text-[11px] font-bold uppercase text-[#8E8D9A]">
                  Categoria
                </th>
                {days.map((d) => {
                  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <th
                      key={formatDateKey(d)}
                      className={cn(
                        "rounded-xl px-2 py-2 text-center",
                        isWeekend ? "bg-[#F3F2FF] text-[#5749C9]" : "bg-[#F7F8FC] text-[#1D1C2B]"
                      )}
                    >
                      <span className="block text-[10px] uppercase opacity-70">
                        {d.toLocaleDateString("pt-BR", { weekday: "short" })}
                      </span>
                      <span className="text-xs font-bold">
                        {d.toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {activeRooms.map((room) => {
                const max = room.totalUnits ?? 1;
                return (
                  <tr key={room.id}>
                    <td className="rounded-xl bg-[#F7F8FC] p-3">
                      <p className="font-bold text-[#1D1C2B]">{room.name}</p>
                      <p className="text-[10px] text-[#8E8D9A]">
                        {max} unidade(s)
                      </p>
                    </td>
                    {days.map((d) => {
                      const dateKey = formatDateKey(d);
                      const occupied = occupancy[`${room.id}:${dateKey}`] ?? 0;
                      const free = Math.max(0, max - occupied);
                      const ratio = max > 0 ? occupied / max : 0;

                      return (
                        <td
                          key={dateKey}
                          className={cn(
                            "rounded-xl p-2 text-center transition-colors",
                            free === 0
                              ? "bg-rose-50 text-rose-700"
                              : ratio >= 0.7
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50/70 text-emerald-700"
                          )}
                        >
                          <p className="text-[11px] font-bold">
                            {free} livre{free === 1 ? "" : "s"}
                          </p>
                          <div className="mt-1 flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => adjustUnits(room.id, dateKey, -1, max)}
                              className="flex size-5 items-center justify-center rounded bg-white text-[11px] font-bold text-[#1D1C2B] shadow-2xs"
                            >
                              -
                            </button>
                            <span className="text-[10px] font-semibold">
                              {occupied}/{max}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustUnits(room.id, dateKey, 1, max)}
                              className="flex size-5 items-center justify-center rounded bg-white text-[11px] font-bold text-[#1D1C2B] shadow-2xs"
                            >
                              +
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
