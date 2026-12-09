export type AIProvider = "simulator" | "gemini" | "ollama";

export type KanbanStage =
  | "Novo Lead"
  | "Cotação Enviada"
  | "Aguardando Pagamento"
  | "Reserva Confirmada";

export type MessageSender = "guest" | "ai" | "human";

export interface ChatMessage {
  id: string;
  sender: MessageSender;
  text: string;
  timestamp: string;
  providerLabel?: string;
  imageUrl?: string;
}

export interface ReservationContext {
  checkIn?: string;
  checkOut?: string;
  guests?: string;
  roomType?: string;
  stage: KanbanStage;
  tags: string[];
}

export interface RoomCategory {
  id: string;
  name: string;
  pricePerNight: number;
  weekendPrice?: number;
  maxGuests: number;
  totalUnits?: number;
  description: string;
  amenities?: string[];
  photos?: string[];
  active?: boolean;
}

export interface HotelSettings {
  hotelName: string;
  logoUrl?: string;
  brandColor?: string;
  checkInTime: string;
  checkOutTime: string;
  breakfastHours: string;
  petFee: number;
  extraBedFee: number;
  depositPercent: number;
  pixKey: string;
  rooms: RoomCategory[];
}

export interface GroupRoomEntry {
  id: string;
  label: string;
  roomCategory: string;
  guests: string;
  docsOk: boolean;
  paid: boolean;
  amount: number;
}

export interface GroupReservation {
  id: string;
  name: string;
  leaderName: string;
  leaderPhone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  discountPercent: number;
  paymentMode: "single" | "per_room";
  rooms: GroupRoomEntry[];
}

export interface AIConfig {
  provider: AIProvider;
  systemPrompt: string;
  geminiApiKey?: string;
  geminiModel: string;
  ollamaUrl: string;
  ollamaModel: string;
}

export const DEFAULT_HOTEL_SETTINGS: HotelSettings = {
  hotelName: "Hotel Vista Mar",
  brandColor: "#8B7CFF",
  checkInTime: "14h",
  checkOutTime: "12h",
  breakfastHours: "06h30 às 10h",
  petFee: 80,
  extraBedFee: 110,
  depositPercent: 30,
  pixKey: "00.000.000/0001-00",
  rooms: [
    {
      id: "room-standard",
      name: "Standard Casal",
      pricePerNight: 320,
      weekendPrice: 380,
      maxGuests: 2,
      totalUnits: 12,
      description: "Cama queen, ambiente aconchegante e café da manhã incluso.",
      amenities: ["Wi-Fi", "Ar-condicionado", "TV Smart", "Café da Manhã"],
      photos: [],
      active: true,
    },
    {
      id: "room-luxo",
      name: "Luxo Varanda",
      pricePerNight: 460,
      weekendPrice: 540,
      maxGuests: 3,
      totalUnits: 8,
      description:
        "Varanda privativa, frigobar abastecido e café da manhã incluso.",
      amenities: [
        "Wi-Fi",
        "Ar-condicionado",
        "Varanda",
        "Frigobar",
        "Café da Manhã",
      ],
      photos: [],
      active: true,
    },
    {
      id: "room-master",
      name: "Suíte Master Vista Mar",
      pricePerNight: 680,
      weekendPrice: 790,
      maxGuests: 4,
      totalUnits: 4,
      description:
        "Vista panorâmica, banheira de hidromassagem e café da manhã incluso.",
      amenities: [
        "Wi-Fi",
        "Ar-condicionado",
        "Vista Mar",
        "Banheira",
        "Varanda",
        "Café da Manhã",
      ],
      photos: [],
      active: true,
    },
  ],
};

export const DEFAULT_HOTEL_PROMPT = `Você é a recepcionista virtual especialista em reservas.
Seja cordial, objetiva e responda sempre em português do Brasil.
Objetivo: coletar datas de check-in/check-out, quantidade de hóspedes e categoria preferida, informar valores exatos conforme o tarifário e conduzir para o fechamento da reserva.
Para reservas de GRUPOS (3+ quartos ou 6+ pessoas), colete: datas, quantidade total de pessoas, distribuição de quartos (casal/solteiro/triplo) e se o pagamento será único ou individual por quarto.`;

export function buildSystemPromptFromSettings(
  settings: HotelSettings,
  customInstructions: string
): string {
  const activeRooms = settings.rooms.filter((r) => r.active !== false);
  const roomsText = activeRooms
    .map((r) => {
      const weekend =
        r.weekendPrice && r.weekendPrice > 0
          ? ` | Fim de semana: R$ ${r.weekendPrice.toFixed(2).replace(".", ",")}/noite`
          : "";
      const amenities = r.amenities?.length
        ? ` | Comodidades: ${r.amenities.join(", ")}`
        : "";
      return `  • ${r.name}: R$ ${r.pricePerNight.toFixed(2).replace(".", ",")}/noite${weekend} (até ${r.maxGuests} pessoas)${amenities} — ${r.description}`;
    })
    .join("\n");

  return `${customInstructions.trim()}

=== DADOS OFICIAIS DO HOTEL (${settings.hotelName}) ===
- Check-in: ${settings.checkInTime} | Check-out: ${settings.checkOutTime}
- Café da manhã incluso (${settings.breakfastHours})
- Quartos e tarifas vigentes:
${roomsText}
- Cama extra: R$ ${settings.extraBedFee}/noite
- Pets: aceitamos pets de pequeno porte (taxa única de R$ ${settings.petFee})
- Pagamento: ${settings.depositPercent}% via Pix (chave: ${settings.pixKey}) para confirmação e restante no check-in.`;
}

export function getNowTime(): string {
  return new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function parseRoomingListText(
  rawText: string,
  defaultCategory: string,
  defaultAmount: number
): GroupRoomEntry[] {
  const lines = rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    const hasDoc =
      /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/.test(line) ||
      /\b(cpf|rg|doc)\b/i.test(line);

    const cleaned = line
      .replace(/^[-•*]\s*/, "")
      .replace(/^(quarto|qto|apto|apt)\s*\d*\s*[:\-–]?\s*/i, "")
      .trim();

    return {
      id: `gr-${Date.now()}-${index}`,
      label: `Quarto ${index + 1}`,
      roomCategory: defaultCategory,
      guests: cleaned || line,
      docsOk: hasDoc,
      paid: false,
      amount: defaultAmount,
    };
  });
}

export function extractContextFromText(
  text: string,
  current: ReservationContext
): ReservationContext {
  const lower = text.toLowerCase();
  const next: ReservationContext = {
    ...current,
    tags: [...current.tags],
  };

  const addTag = (tag: string) => {
    if (!next.tags.includes(tag)) {
      next.tags.push(tag);
    }
  };

  const dates = text.match(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g);
  if (dates && dates.length >= 1) {
    next.checkIn = dates[0];
    if (dates.length >= 2) {
      next.checkOut = dates[1];
    }
  }

  const guestsMatch = lower.match(/(\d+)\s*(adultos?|pessoas?|h[óo]spedes?)/);
  if (guestsMatch) {
    next.guests = `${guestsMatch[1]} ${guestsMatch[2]}`;
    if (Number(guestsMatch[1]) >= 6) {
      addTag("Grupo");
    }
  } else if (lower.includes("casal")) {
    next.guests = "2 adultos";
    addTag("Casal");
  }

  const roomsMatch = lower.match(/(\d+)\s*(quartos?|su[íi]tes?|aptos?)/);
  if (roomsMatch && Number(roomsMatch[1]) >= 3) {
    addTag("Grupo");
  }

  if (
    lower.includes("grupo") ||
    lower.includes("excursão") ||
    lower.includes("excursao") ||
    lower.includes("empresa") ||
    lower.includes("casamento") ||
    lower.includes("equipe")
  ) {
    addTag("Grupo");
  }

  if (
    lower.includes("master") ||
    lower.includes("suíte") ||
    lower.includes("suite")
  ) {
    next.roomType = "Suíte Master Vista Mar";
    addTag("Suíte Master");
  } else if (lower.includes("luxo")) {
    next.roomType = "Luxo Varanda";
    addTag("Luxo");
  } else if (lower.includes("standard")) {
    next.roomType = "Standard Casal";
    addTag("Standard");
  }

  if (
    lower.includes("pet") ||
    lower.includes("cachorro") ||
    lower.includes("gato")
  ) {
    addTag("Pet Friendly");
  }

  if (
    lower.includes("pix") ||
    lower.includes("fechar") ||
    lower.includes("confirmar") ||
    lower.includes("reservar agora")
  ) {
    next.stage = "Aguardando Pagamento";
    addTag("Quente");
  } else if (
    lower.includes("valor") ||
    lower.includes("preço") ||
    lower.includes("diária") ||
    lower.includes("disponível") ||
    dates
  ) {
    if (next.stage === "Novo Lead") {
      next.stage = "Cotação Enviada";
    }
  }

  return next;
}

export function generateSimulatedReply(
  userText: string,
  ctx: ReservationContext,
  settings: HotelSettings = DEFAULT_HOTEL_SETTINGS
): string {
  const lower = userText.toLowerCase();
  const activeRooms = settings.rooms.filter((r) => r.active !== false);

  if (
    ctx.tags.includes("Grupo") ||
    lower.includes("grupo") ||
    lower.includes("excurs") ||
    lower.includes("empresa")
  ) {
    return `Que ótimo, atendemos grupos e temos condições especiais! Para montar o orçamento completo do seu grupo no ${settings.hotelName}, me informe por favor:\n1. Datas de check-in e check-out\n2. Total de pessoas e distribuição desejada (ex.: quantos quartos casal/duplo/triplo)\n3. Se o pagamento será único (líder/empresa) ou individual por quarto.`;
  }

  if (
    lower.includes("pet") ||
    lower.includes("cachorro") ||
    lower.includes("gato")
  ) {
    return `Aceitamos pets de pequeno porte com muito carinho! Há uma taxa única de ${formatBRL(settings.petFee)} por estadia. O café da manhã também está incluso em todas as diárias (${settings.breakfastHours}). Gostaria de verificar disponibilidade para alguma data específica?`;
  }

  if (
    lower.includes("pix") ||
    lower.includes("fechar") ||
    lower.includes("confirmar")
  ) {
    const quarto = ctx.roomType ?? "categoria escolhida";
    const periodo =
      ctx.checkIn && ctx.checkOut
        ? `de ${ctx.checkIn} a ${ctx.checkOut}`
        : "para o período solicitado";
    return `Perfeito! Já pré-separei sua reserva na ${quarto} ${periodo}. Para confirmar, solicitamos ${settings.depositPercent}% via Pix (chave: ${settings.pixKey} — ${settings.hotelName}). Assim que enviar o comprovante aqui, nossa recepção emite o voucher na hora!`;
  }

  if (
    lower.includes("valor") ||
    lower.includes("preço") ||
    lower.includes("diária")
  ) {
    const list = activeRooms
      .map((r) => `• ${r.name}: ${formatBRL(r.pricePerNight)}/noite`)
      .join("\n");
    return `Nossas diárias com café da manhã incluso são:\n${list}\n\nQual categoria combina mais com a sua viagem e para quais datas você pretende vir?`;
  }

  if (ctx.checkIn && ctx.checkOut) {
    const firstRoom = activeRooms[0];
    const room =
      ctx.roomType ??
      (firstRoom
        ? `${firstRoom.name} (${formatBRL(firstRoom.pricePerNight)}/noite)`
        : "nossas categorias disponíveis");
    const people = ctx.guests ? ` para ${ctx.guests}` : "";
    return `Verifiquei aqui e temos disponibilidade de ${ctx.checkIn} a ${ctx.checkOut}${people}! Podemos oferecer ${room}, já com café da manhã incluso e check-in a partir das ${settings.checkInTime}. Quer que eu calcule o total e reserve para você?`;
  }

  return "Com certeza, posso te ajudar com a sua reserva! Para passar a cotação exata, me informe por favor: data de check-in, data de check-out e quantas pessoas serão.";
}

export async function generateAIReply(
  config: AIConfig,
  history: Array<{ sender: MessageSender; text: string }>,
  context?: ReservationContext
): Promise<{ reply: string; providerLabel: string }> {
  const lastGuestMsg =
    [...history].reverse().find((m) => m.sender === "guest")?.text ?? "";

  if (config.provider === "simulator") {
    const reply = generateSimulatedReply(
      lastGuestMsg,
      context ?? { stage: "Novo Lead", tags: [] }
    );
    return { reply, providerLabel: "Simulador Local" };
  }

  if (config.provider === "gemini") {
    const apiKey = (
      config.geminiApiKey ||
      process.env.GEMINI_API_KEY ||
      ""
    ).trim();

    if (!apiKey) {
      throw new Error(
        "Chave do Gemini não encontrada. Configure GEMINI_API_KEY no .env.local ou informe no painel lateral."
      );
    }

    const model = config.geminiModel || "gemini-2.5-flash";
    const contents = history.map((msg) => ({
      role: msg.sender === "guest" ? "user" : "model",
      parts: [{ text: msg.text }],
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: config.systemPrompt }] },
          contents,
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(
        `Erro Gemini (${response.status}): ${errText.slice(0, 160)}`
      );
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) {
      throw new Error("O Gemini não retornou texto na resposta.");
    }

    return { reply, providerLabel: `Gemini (${model})` };
  }

  const model = config.ollamaModel || "llama3.2";
  const endpoint = config.ollamaUrl || "http://localhost:11434/api/chat";
  const messages = [
    { role: "system", content: config.systemPrompt },
    ...history.map((msg) => ({
      role: msg.sender === "guest" ? "user" : "assistant",
      content: msg.text,
    })),
  ];

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Erro IA Local (${response.status}). Verifique se o Ollama está rodando em ${endpoint}.`
    );
  }

  const data = (await response.json()) as {
    message?: { content?: string };
  };
  const reply = data.message?.content?.trim();
  if (!reply) {
    throw new Error("A IA local não retornou conteúdo.");
  }

  return { reply, providerLabel: `IA Local (${model})` };
}
