"use client";

import { useState } from "react";
import {
  BedDouble,
  ImagePlus,
  Link2,
  Palette,
  Plus,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type HotelSettings, type RoomCategory } from "@/lib/ai-service";

interface RoomsModuleProps {
  hotelSettings: HotelSettings;
  onUpdateSettings: (updater: (prev: HotelSettings) => HotelSettings) => void;
}

const AMENITY_OPTIONS = [
  "Wi-Fi",
  "Ar-condicionado",
  "TV Smart",
  "Frigobar",
  "Varanda",
  "Vista Mar",
  "Banheira",
  "Café da Manhã",
  "Acessível",
];

const BRAND_COLORS = ["#8B7CFF", "#0EA5E9", "#10B981", "#F59E0B", "#E11D48"];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erro ao ler imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagem inválido."));
      img.onload = () => {
        const maxWidth = 720;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function RoomsModule({
  hotelSettings,
  onUpdateSettings,
}: RoomsModuleProps) {
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomPrice, setNewRoomPrice] = useState("390");
  const [newRoomWeekendPrice, setNewRoomWeekendPrice] = useState("450");
  const [newRoomGuests, setNewRoomGuests] = useState("2");
  const [newRoomUnits, setNewRoomUnits] = useState("5");
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [photoUrlByRoom, setPhotoUrlByRoom] = useState<Record<string, string>>(
    {}
  );

  const updateRoom = (
    roomId: string,
    updater: (room: RoomCategory) => RoomCategory
  ) => {
    onUpdateSettings((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? updater(r) : r)),
    }));
  };

  const handleUploadPhotos = async (
    roomId: string,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    const compressed: string[] = [];
    for (const file of Array.from(files).slice(0, 5)) {
      try {
        const dataUrl = await compressImageToDataUrl(file);
        compressed.push(dataUrl);
      } catch {
        // Ignora arquivo inválido
      }
    }
    if (compressed.length > 0) {
      updateRoom(roomId, (room) => ({
        ...room,
        photos: [...(room.photos ?? []), ...compressed],
      }));
    }
  };

  const handleUploadLogo = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onUpdateSettings((p) => ({ ...p, logoUrl: dataUrl }));
    } catch {
      // Ignora arquivo inválido
    }
  };

  const handleAddPhotoUrl = (roomId: string) => {
    const url = (photoUrlByRoom[roomId] ?? "").trim();
    if (!url) return;
    updateRoom(roomId, (room) => ({
      ...room,
      photos: [...(room.photos ?? []), url],
    }));
    setPhotoUrlByRoom((prev) => ({ ...prev, [roomId]: "" }));
  };

  const handleSetCoverPhoto = (roomId: string, photoIndex: number) => {
    updateRoom(roomId, (room) => {
      const photos = [...(room.photos ?? [])];
      if (photoIndex <= 0 || photoIndex >= photos.length) return room;
      const [selected] = photos.splice(photoIndex, 1);
      photos.unshift(selected);
      return { ...room, photos };
    });
  };

  const handleRemovePhoto = (roomId: string, photoIndex: number) => {
    updateRoom(roomId, (room) => ({
      ...room,
      photos: (room.photos ?? []).filter((_, idx) => idx !== photoIndex),
    }));
  };

  const handleToggleAmenity = (roomId: string, amenity: string) => {
    updateRoom(roomId, (room) => {
      const current = room.amenities ?? [];
      const exists = current.includes(amenity);
      return {
        ...room,
        amenities: exists
          ? current.filter((a) => a !== amenity)
          : [...current, amenity],
      };
    });
  };

  const handleAddRoom = () => {
    const name = newRoomName.trim();
    const price = Number(newRoomPrice);
    const weekendPrice = Number(newRoomWeekendPrice);
    const maxGuests = Number(newRoomGuests);
    const totalUnits = Number(newRoomUnits);
    if (!name || Number.isNaN(price) || price <= 0) return;

    const newRoom: RoomCategory = {
      id: `room-${Date.now()}`,
      name,
      pricePerNight: price,
      weekendPrice:
        !Number.isNaN(weekendPrice) && weekendPrice > 0
          ? weekendPrice
          : undefined,
      maxGuests: Number.isNaN(maxGuests) || maxGuests < 1 ? 2 : maxGuests,
      totalUnits: Number.isNaN(totalUnits) || totalUnits < 1 ? 1 : totalUnits,
      description:
        newRoomDesc.trim() || "Café da manhã incluso, Wi-Fi e ar-condicionado.",
      amenities: ["Wi-Fi", "Ar-condicionado", "Café da Manhã"],
      photos: [],
      active: true,
    };

    onUpdateSettings((prev) => ({
      ...prev,
      rooms: [...prev.rooms, newRoom],
    }));
    setNewRoomName("");
    setNewRoomPrice("390");
    setNewRoomWeekendPrice("450");
    setNewRoomGuests("2");
    setNewRoomUnits("5");
    setNewRoomDesc("");
  };

  return (
    <main className="flex flex-1 justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[330px_1fr]">
        {/* Coluna Esquerda: Políticas + White-Label */}
        <div className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
              <BedDouble className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Políticas, Pix &amp; Marca
              </h2>
              <p className="text-[11px] text-[#8E8D9A]">
                White-Label e regras do hotel
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl bg-[#F7F8FC] p-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                Nome do Hotel
              </label>
              <input
                type="text"
                value={hotelSettings.hotelName}
                onChange={(e) =>
                  onUpdateSettings((p) => ({ ...p, hotelName: e.target.value }))
                }
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
              />
            </div>

            {/* White-Label: Logo e Cor */}
            <div className="space-y-2 rounded-xl bg-white p-3">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-[#5B5A68]">
                <Palette className="size-3.5 text-[#8B7CFF]" />
                Cor &amp; Logo (White-Label)
              </span>
              <div className="flex items-center gap-1.5">
                {BRAND_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((p) => ({ ...p, brandColor: color }))
                    }
                    style={{ backgroundColor: color }}
                    className={cn(
                      "size-6 rounded-full transition-transform",
                      hotelSettings.brandColor === color &&
                        "scale-110 ring-2 ring-[#1D1C2B] ring-offset-1"
                    )}
                    aria-label={`Selecionar cor ${color}`}
                  />
                ))}
                <label className="ml-auto cursor-pointer rounded-full bg-[#F5F6FA] px-2.5 py-1 text-[10px] font-semibold text-[#5B5A68] hover:bg-[#ECECF5]">
                  Subir Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleUploadLogo(e.target.files)}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                Chave Pix (Confirmação)
              </label>
              <input
                type="text"
                value={hotelSettings.pixKey}
                onChange={(e) =>
                  onUpdateSettings((p) => ({ ...p, pixKey: e.target.value }))
                }
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#5B5A68]">
                  Sinal (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={hotelSettings.depositPercent}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({
                      ...p,
                      depositPercent: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded-xl bg-white px-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#5B5A68]">
                  Pet (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  value={hotelSettings.petFee}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({
                      ...p,
                      petFee: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded-xl bg-white px-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#5B5A68]">
                  Cama Extra
                </label>
                <input
                  type="number"
                  min={0}
                  value={hotelSettings.extraBedFee}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({
                      ...p,
                      extraBedFee: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded-xl bg-white px-2.5 text-xs outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#5B5A68]">
                  Check-in
                </label>
                <input
                  type="text"
                  value={hotelSettings.checkInTime}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({
                      ...p,
                      checkInTime: e.target.value,
                    }))
                  }
                  className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#5B5A68]">
                  Check-out
                </label>
                <input
                  type="text"
                  value={hotelSettings.checkOutTime}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({
                      ...p,
                      checkOutTime: e.target.value,
                    }))
                  }
                  className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Coluna Direita: Categorias + Fotos */}
        <div className="space-y-4 rounded-3xl bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-sm font-bold text-[#1D1C2B]">
              Categorias de Quartos ({hotelSettings.rooms.length})
            </h2>
            <p className="text-xs text-[#8E8D9A]">
              Fotos cadastradas aqui podem ser enviadas no Chat e no WhatsApp.
            </p>
          </div>

          <div className="space-y-4">
            {hotelSettings.rooms.map((room) => {
              const isActive = room.active !== false;
              const photos = room.photos ?? [];
              const amenities = room.amenities ?? [];

              return (
                <div
                  key={room.id}
                  className={cn(
                    "space-y-3.5 rounded-2xl bg-[#F7F8FC] p-4 transition-opacity",
                    !isActive && "opacity-60"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-[200px] flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#1D1C2B]">
                          {room.name}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            updateRoom(room.id, (r) => ({
                              ...r,
                              active: r.active === false ? true : false,
                            }))
                          }
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                            isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-zinc-200 text-zinc-600"
                          )}
                        >
                          {isActive ? "Ativo" : "Pausado"}
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5B5A68]">
                        {room.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="rounded-xl bg-white px-2.5 py-1.5 shadow-xs">
                        <span className="block text-[9px] font-semibold uppercase text-[#8E8D9A]">
                          Semana (R$)
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={room.pricePerNight}
                          onChange={(e) =>
                            updateRoom(room.id, (r) => ({
                              ...r,
                              pricePerNight: Math.max(
                                0,
                                Number(e.target.value)
                              ),
                            }))
                          }
                          className="w-16 text-xs font-bold text-[#1D1C2B] outline-none"
                        />
                      </div>

                      <div className="rounded-xl bg-white px-2.5 py-1.5 shadow-xs">
                        <span className="block text-[9px] font-semibold uppercase text-[#8E8D9A]">
                          Fim de Sem.
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={room.weekendPrice ?? ""}
                          placeholder="—"
                          onChange={(e) =>
                            updateRoom(room.id, (r) => ({
                              ...r,
                              weekendPrice: e.target.value
                                ? Math.max(0, Number(e.target.value))
                                : undefined,
                            }))
                          }
                          className="w-16 text-xs font-bold text-[#5749C9] outline-none"
                        />
                      </div>

                      <div className="rounded-xl bg-white px-2.5 py-1.5 shadow-xs">
                        <span className="flex items-center gap-1 text-[9px] font-semibold uppercase text-[#8E8D9A]">
                          <Users className="size-2.5" /> Máx / Qtd
                        </span>
                        <div className="flex items-center gap-1 text-xs font-bold text-[#1D1C2B]">
                          <span>{room.maxGuests}p</span>
                          <span className="text-[#B8B7C4]">•</span>
                          <input
                            type="number"
                            min={1}
                            value={room.totalUnits ?? 1}
                            onChange={(e) =>
                              updateRoom(room.id, (r) => ({
                                ...r,
                                totalUnits: Math.max(
                                  1,
                                  Number(e.target.value)
                                ),
                              }))
                            }
                            className="w-8 outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={hotelSettings.rooms.length <= 1}
                        onClick={() =>
                          onUpdateSettings((prev) =>
                            prev.rooms.length <= 1
                              ? prev
                              : {
                                  ...prev,
                                  rooms: prev.rooms.filter(
                                    (r) => r.id !== room.id
                                  ),
                                }
                          )
                        }
                        className="flex size-9 items-center justify-center rounded-xl bg-white text-[#8E8D9A] hover:text-rose-500 disabled:opacity-30"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Galeria de Fotos */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {photos.map((photo, idx) => (
                        <div
                          key={`${room.id}-photo-${idx}`}
                          className="group relative size-20 overflow-hidden rounded-xl bg-white shadow-xs"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo}
                            alt={`${room.name} foto ${idx + 1}`}
                            className="size-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute left-1 top-1 rounded-full bg-[#1D1C2B]/80 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                              Capa
                            </span>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetCoverPhoto(room.id, idx)
                                }
                                className="flex size-6 items-center justify-center rounded-full bg-white text-amber-500"
                              >
                                <Star className="size-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(room.id, idx)}
                              className="flex size-6 items-center justify-center rounded-full bg-white text-rose-600"
                            >
                              <X className="size-3" />
                            </button>
                          </div>
                        </div>
                      ))}

                      <label className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#C9C6E8] bg-white text-[10px] font-semibold text-[#6C5CE7] transition-colors hover:bg-[#F3F2FF]">
                        <ImagePlus className="size-4" />
                        <span>Add foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadPhotos(room.id, e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#9E9DA8]" />
                        <input
                          type="url"
                          value={photoUrlByRoom[room.id] ?? ""}
                          onChange={(e) =>
                            setPhotoUrlByRoom((prev) => ({
                              ...prev,
                              [room.id]: e.target.value,
                            }))
                          }
                          placeholder="Ou cole o link de uma foto (https://...)"
                          className="h-8 w-full rounded-xl bg-white pl-8 pr-3 text-[11px] outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddPhotoUrl(room.id)}
                        className="h-8 rounded-xl bg-white px-3 text-[11px] font-semibold text-[#5749C9] shadow-xs hover:bg-[#ECEBFF]"
                      >
                        Adicionar URL
                      </button>
                    </div>
                  </div>

                  {/* Comodidades */}
                  <div className="flex flex-wrap gap-1.5">
                    {AMENITY_OPTIONS.map((amenity) => {
                      const selected = amenities.includes(amenity);
                      return (
                        <button
                          key={amenity}
                          type="button"
                          onClick={() => handleToggleAmenity(room.id, amenity)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors",
                            selected
                              ? "bg-[#8B7CFF] text-white"
                              : "bg-white text-[#6E6D7A] hover:bg-[#ECEBFF]"
                          )}
                        >
                          {amenity}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddRoom();
            }}
            className="grid grid-cols-1 gap-2.5 rounded-2xl border border-dashed border-[#D8D7E8] p-4 sm:grid-cols-6"
          >
            <input
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="Nome (ex.: Triplo Família)"
              className="h-9 rounded-xl bg-[#F5F6FA] px-3 text-xs outline-none sm:col-span-2"
            />
            <input
              type="number"
              value={newRoomPrice}
              onChange={(e) => setNewRoomPrice(e.target.value)}
              placeholder="Semana (R$)"
              className="h-9 rounded-xl bg-[#F5F6FA] px-3 text-xs outline-none"
            />
            <input
              type="number"
              value={newRoomWeekendPrice}
              onChange={(e) => setNewRoomWeekendPrice(e.target.value)}
              placeholder="Fim Sem. (R$)"
              className="h-9 rounded-xl bg-[#F5F6FA] px-3 text-xs outline-none"
            />
            <input
              type="number"
              value={newRoomGuests}
              onChange={(e) => setNewRoomGuests(e.target.value)}
              placeholder="Hóspedes"
              className="h-9 rounded-xl bg-[#F5F6FA] px-3 text-xs outline-none"
            />
            <input
              type="number"
              value={newRoomUnits}
              onChange={(e) => setNewRoomUnits(e.target.value)}
              placeholder="Qtd. qtos"
              className="h-9 rounded-xl bg-[#F5F6FA] px-3 text-xs outline-none"
            />
            <input
              type="text"
              value={newRoomDesc}
              onChange={(e) => setNewRoomDesc(e.target.value)}
              placeholder="Descrição curta (cama, vista, diferenciais...)"
              className="h-9 rounded-xl bg-[#F5F6FA] px-3 text-xs outline-none sm:col-span-4"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#8B7CFF] px-4 text-xs font-semibold text-white hover:bg-[#7A6AF5] sm:col-span-2"
            >
              <Plus className="size-4" />
              Adicionar Categoria
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
