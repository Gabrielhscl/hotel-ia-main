import {
  type ChatMessage,
  type GroupReservation,
  type HotelSettings,
  type KanbanStage,
  type ReservationContext,
} from "./ai-service";

export type ModuleId =
  | "dashboard"
  | "chat"
  | "kanban"
  | "occupancy"
  | "groups"
  | "precheckin"
  | "clients"
  | "partners"
  | "rooms"
  | "templates"
  | "whatsapp"
  | "training";

export interface ModuleDefinition {
  id: ModuleId;
  label: string;
  description: string;
  tier: "Base" | "Add-on";
  monthlyPrice: number;
  required?: boolean;
}

export const MODULES_CATALOG: ModuleDefinition[] = [
  {
    id: "chat",
    label: "Chat IA & Copiloto",
    description: "Atendimento automático, sugestões da IA e notas do hóspede.",
    tier: "Base",
    monthlyPrice: 149,
    required: true,
  },
  {
    id: "training",
    label: "Motor de IA",
    description: "Configuração Gemini, IA Local (Ollama) e treinamento do hotel.",
    tier: "Base",
    monthlyPrice: 0,
    required: true,
  },
  {
    id: "dashboard",
    label: "Dashboard & Plantão",
    description: "KPIs, ações urgentes, passagem de plantão e backup.",
    tier: "Add-on",
    monthlyPrice: 49,
  },
  {
    id: "kanban",
    label: "Kanban & Tags",
    description: "Funil visual com arrastar e soltar e motivos de perda.",
    tier: "Add-on",
    monthlyPrice: 59,
  },
  {
    id: "occupancy",
    label: "Mapa de Ocupação",
    description: "Calendário visual por data e categoria para evitar overbooking.",
    tier: "Add-on",
    monthlyPrice: 79,
  },
  {
    id: "groups",
    label: "Reservas de Grupos",
    description: "Cotação multi-quartos, desconto em R$ e Rooming List.",
    tier: "Add-on",
    monthlyPrice: 89,
  },
  {
    id: "precheckin",
    label: "Pré-Check-in (TOTVS)",
    description: "Coleta via WhatsApp, leitor de dados e cópia rápida para o TOTVS.",
    tier: "Add-on",
    monthlyPrice: 69,
  },
  {
    id: "clients",
    label: "Clientes & Empresas",
    description: "Cadastro de hóspedes a trabalho associados às empresas.",
    tier: "Add-on",
    monthlyPrice: 59,
  },
  {
    id: "partners",
    label: "Convênios & Comissões",
    description: "Acordos corporativos, tarifas fixas e controle de comissões.",
    tier: "Add-on",
    monthlyPrice: 69,
  },
  {
    id: "rooms",
    label: "Quartos, Fotos & Tarifas",
    description: "Galeria de fotos, tarifa fim de semana e White-Label.",
    tier: "Add-on",
    monthlyPrice: 49,
  },
  {
    id: "templates",
    label: "Templates Rápidos",
    description: "Mensagens prontas com variáveis automáticas e voucher.",
    tier: "Add-on",
    monthlyPrice: 29,
  },
  {
    id: "whatsapp",
    label: "WhatsApp QR (Evolution)",
    description: "Pareamento via QR Code, envio de fotos e webhook automático.",
    tier: "Add-on",
    monthlyPrice: 99,
  },
];

export type EnabledModulesMap = Record<ModuleId, boolean>;

export const DEFAULT_ENABLED_MODULES: EnabledModulesMap = {
  dashboard: true,
  chat: true,
  kanban: true,
  occupancy: true,
  groups: true,
  precheckin: true,
  clients: true,
  partners: true,
  rooms: true,
  templates: true,
  whatsapp: true,
  training: true,
};

export const LOSS_REASONS = [
  "Preço",
  "Sem vaga",
  "Não respondeu",
  "Outro hotel",
  "Desistiu da viagem",
] as const;

export type LossReason = (typeof LOSS_REASONS)[number];

/** Mapa de ocupação: chave `${roomId}:${YYYY-MM-DD}` -> unidades ocupadas */
export type OccupancyMap = Record<string, number>;

export interface PreCheckinRecord {
  id: string;
  guestName: string;
  cpf: string;
  rg: string;
  birthDate: string;
  phone: string;
  email: string;
  cityState: string;
  carPlate: string;
  arrivalTime: string;
  checkInDate: string;
  roomType: string;
  companyName: string;
  companions: string;
  status: "Aguardando" | "Preenchido" | "Lançado no TOTVS";
}

export interface CompanyPartner {
  id: string;
  name: string;
  cnpj: string;
  contactName: string;
  phone: string;
  email: string;
  type: "Empresa Conveniada" | "Agência / Guia";
  discountPercent: number;
  fixedRate?: number;
  commissionPercent: number;
  billingType: "Faturado (Boleto)" | "Pix / Cartão no Check-in";
  notes?: string;
}

export interface GuestProfile {
  id: string;
  fullName: string;
  cpf: string;
  phone: string;
  email: string;
  travelPurpose: "A Trabalho" | "Lazer";
  companyId?: string;
  preferences?: string;
  staysCount: number;
}

export interface CommissionEntry {
  id: string;
  partnerId: string;
  guestName: string;
  checkIn: string;
  reservationTotal: number;
  commissionPercent: number;
  commissionValue: number;
  status: "Pendente" | "Pago";
}

export interface Conversation {
  id: string;
  remoteJid?: string;
  guestName: string;
  email?: string;
  phone: string;
  createdAt: string;
  aiEnabled: boolean;
  suggestedReply?: string;
  pixReceiptAlert?: string;
  lostReason?: LossReason;
  notes: Array<{ id: string; text: string; date: string }>;
  context: ReservationContext;
  messages: ChatMessage[];
}

export interface MessageTemplate {
  id: string;
  title: string;
  category: "Atendimento" | "Pagamento" | "Confirmação" | "Pós-venda";
  body: string;
}

export interface ShiftNote {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
}

export const KANBAN_STAGES: KanbanStage[] = [
  "Novo Lead",
  "Cotação Enviada",
  "Aguardando Pagamento",
  "Reserva Confirmada",
];

export const STAGE_BADGE: Record<KanbanStage, string> = {
  "Novo Lead": "bg-[#8B7CFF]/15 text-[#6455E0]",
  "Cotação Enviada": "bg-amber-500/15 text-amber-700",
  "Aguardando Pagamento": "bg-sky-500/15 text-sky-700",
  "Reserva Confirmada": "bg-emerald-500/15 text-emerald-700",
};

export const QUICK_PROMPTS = [
  "Tem quarto de 20/12 a 23/12 para 2 adultos?",
  "Quero orçamento para um grupo de 10 pessoas (4 quartos)",
  "Vocês aceitam pet? Café da manhã incluso?",
  "Quero fechar a reserva, pode mandar o Pix!",
];

export const INITIAL_COMPANIES: CompanyPartner[] = [
  {
    id: "comp-1",
    name: "Nordeste Engenharia Ltda",
    cnpj: "12.345.678/0001-90",
    contactName: "Patrícia Mendes (RH)",
    phone: "+55 81 99800-1122",
    email: "viagens@nordesteeng.com.br",
    type: "Empresa Conveniada",
    discountPercent: 12,
    fixedRate: 280,
    commissionPercent: 0,
    billingType: "Faturado (Boleto)",
    notes: "Faturamento 15 dias após check-out. Enviar NF por e-mail.",
  },
  {
    id: "comp-2",
    name: "Rota Litoral Turismo",
    cnpj: "23.456.789/0001-44",
    contactName: "Marcelo Guia",
    phone: "+55 81 99123-4567",
    email: "reservas@rotalitoral.com.br",
    type: "Agência / Guia",
    discountPercent: 5,
    commissionPercent: 10,
    billingType: "Pix / Cartão no Check-in",
    notes: "Comissão de 10% paga via Pix toda sexta-feira.",
  },
];

export const INITIAL_GUESTS: GuestProfile[] = [
  {
    id: "guest-1",
    fullName: "Carlos Eduardo Nogueira",
    cpf: "321.654.987-00",
    phone: "+55 11 98455-1920",
    email: "carlos.edu@nordesteeng.com.br",
    travelPurpose: "A Trabalho",
    companyId: "comp-1",
    preferences: "Andar alto, mesa para notebook, nota fiscal para empresa.",
    staysCount: 6,
  },
  {
    id: "guest-2",
    fullName: "Mariana Silva",
    cpf: "111.222.333-44",
    phone: "+55 81 99812-4410",
    email: "mariana.silva@gmail.com",
    travelPurpose: "Lazer",
    preferences: "Quarto silencioso, cama queen.",
    staysCount: 2,
  },
];

export const INITIAL_PRECHECKINS: PreCheckinRecord[] = [
  {
    id: "pc-1",
    guestName: "Carlos Eduardo Nogueira",
    cpf: "321.654.987-00",
    rg: "8.442.190 SDS-PE",
    birthDate: "14/05/1988",
    phone: "+55 11 98455-1920",
    email: "carlos.edu@nordesteeng.com.br",
    cityState: "São Paulo / SP",
    carPlate: "QWE-4R56",
    arrivalTime: "15:30",
    checkInDate: "18/12",
    roomType: "Suíte Master Vista Mar",
    companyName: "Nordeste Engenharia Ltda",
    companions: "Sem acompanhantes",
    status: "Preenchido",
  },
];

export const INITIAL_COMMISSIONS: CommissionEntry[] = [
  {
    id: "com-1",
    partnerId: "comp-2",
    guestName: "Família Oliveira (4 noites)",
    checkIn: "10/12",
    reservationTotal: 1840,
    commissionPercent: 10,
    commissionValue: 184,
    status: "Pendente",
  },
];

export const DEFAULT_SHIFT_NOTES: ShiftNote[] = [
  {
    id: "sn-1",
    text: "Conferir comprovante Pix da Fernanda Rocha (Luxo Varanda 24/12).",
    done: false,
    createdAt: "Hoje • 12:20",
  },
  {
    id: "sn-2",
    text: "Cobrar CPF pendente do Quarto 3 do grupo Equipe Tech Summit.",
    done: false,
    createdAt: "Hoje • 13:10",
  },
];

export const DEFAULT_TEMPLATES: MessageTemplate[] = [
  {
    id: "tpl-welcome",
    title: "Boas-vindas & Coleta de Datas",
    category: "Atendimento",
    body: "Olá, {{nome}}! Seja bem-vindo(a) ao {{hotel}}. Para verificar disponibilidade e passar a melhor tarifa, me informe por favor: data de check-in, check-out e quantidade de hóspedes.",
  },
  {
    id: "tpl-pix",
    title: "Dados Pix para Sinal",
    category: "Pagamento",
    body: "Olá, {{nome}}! Para garantir sua reserva no quarto {{quarto}} ({{checkin}} a {{checkout}}), basta enviar o sinal via Pix:\n\n🔑 Chave Pix: {{pix}}\n🏨 Favorecido: {{hotel}}\n\nAssim que enviar o comprovante por aqui, já emitimos seu voucher!",
  },
  {
    id: "tpl-voucher",
    title: "Voucher de Reserva Confirmada",
    category: "Confirmação",
    body: "✅ *RESERVA CONFIRMADA — {{hotel}}*\n\n👤 Hóspede: {{nome}}\n🛏️ Categoria: {{quarto}}\n📅 Check-in: {{checkin}} (a partir das {{hora_checkin}})\n📅 Check-out: {{checkout}} (até {{hora_checkout}})\n☕ Café da manhã incluso!\n\nAgradecemos a preferência e esperamos por você!",
  },
  {
    id: "tpl-followup",
    title: "Follow-up de Cotação",
    category: "Atendimento",
    body: "Olá, {{nome}}! Passando para saber se ficou alguma dúvida sobre a cotação no {{hotel}} para {{checkin}} a {{checkout}}. Ainda temos disponibilidade no quarto {{quarto}}, posso segurar para você?",
  },
  {
    id: "tpl-review",
    title: "Pós-checkout & Avaliação",
    category: "Pós-venda",
    body: "Olá, {{nome}}! Foi um prazer receber você no {{hotel}}. Esperamos que tenha tido uma excelente estadia! Se puder nos avaliar com uma nota de 1 a 5, ficaremos muito gratos.",
  },
];

export const INITIAL_GROUPS: GroupReservation[] = [
  {
    id: "grp-1",
    name: "Equipe Tech Summit Recife",
    leaderName: "Roberto Almeida",
    leaderPhone: "+55 81 99741-8820",
    checkIn: "15/01",
    checkOut: "18/01",
    nights: 3,
    discountPercent: 10,
    paymentMode: "per_room",
    rooms: [
      {
        id: "gr-1",
        label: "Quarto 1",
        roomCategory: "Standard Casal",
        guests: "Roberto Almeida e Camila Souza",
        docsOk: true,
        paid: true,
        amount: 864,
      },
      {
        id: "gr-2",
        label: "Quarto 2",
        roomCategory: "Standard Casal",
        guests: "Lucas Pereira e Thiago Lima",
        docsOk: true,
        paid: false,
        amount: 864,
      },
      {
        id: "gr-3",
        label: "Quarto 3",
        roomCategory: "Luxo Varanda",
        guests: "Ana Beatriz, Juliana Costa e Paula Reis",
        docsOk: false,
        paid: false,
        amount: 1242,
      },
    ],
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: "conv-1",
    guestName: "Mariana Silva",
    email: "mariana.silva@gmail.com",
    phone: "+55 81 99812-4410",
    createdAt: "06 Dez, 2026 • 14:02",
    aiEnabled: true,
    notes: [
      {
        id: "n-1",
        text: "Prefere quarto silencioso em andar alto.",
        date: "06 Dez, 2026",
      },
    ],
    context: {
      stage: "Novo Lead",
      tags: ["Simulação", "Casal"],
    },
    messages: [
      {
        id: "m-1",
        sender: "ai",
        text: "Olá! Bem-vinda ao Hotel Vista Mar. Sou sua assistente de reservas. Para quais datas você gostaria de consultar disponibilidade?",
        timestamp: "14:02",
        providerLabel: "Simulador",
      },
    ],
  },
  {
    id: "conv-2",
    guestName: "Carlos Eduardo",
    email: "carlos.edu@nordesteeng.com.br",
    phone: "+55 11 98455-1920",
    createdAt: "06 Dez, 2026 • 13:40",
    aiEnabled: true,
    notes: [
      {
        id: "n-2",
        text: "Cliente recorrente. Perguntou sobre late check-out.",
        date: "06 Dez, 2026",
      },
    ],
    context: {
      checkIn: "18/12",
      checkOut: "21/12",
      guests: "2 adultos",
      roomType: "Suíte Master Vista Mar",
      stage: "Cotação Enviada",
      tags: ["VIP", "Suíte Master"],
    },
    messages: [
      {
        id: "m-2",
        sender: "guest",
        text: "Boa tarde! Vocês têm Suíte Master disponível de 18/12 a 21/12 para 2 adultos?",
        timestamp: "13:40",
      },
      {
        id: "m-3",
        sender: "ai",
        text: "Boa tarde, Carlos! Temos disponibilidade na Suíte Master Vista Mar de 18/12 a 21/12 (3 diárias) para 2 adultos com café da manhã incluso. O total fica em R$ 2.040 (R$ 680/noite). Deseja garantir a reserva com 30% via Pix?",
        timestamp: "13:41",
        providerLabel: "Simulador",
      },
    ],
  },
  {
    id: "conv-3",
    guestName: "Fernanda Rocha",
    email: "fernanda.rocha@hotmail.com",
    phone: "+55 81 99104-7721",
    createdAt: "06 Dez, 2026 • 12:15",
    aiEnabled: false,
    pixReceiptAlert:
      "Comprovante Pix de R$ 438 detectado — pronto para confirmar.",
    suggestedReply:
      "Perfeito, Fernanda! Assim que fizer o Pix de R$ 438 (30% do total de R$ 1.460), pode me mandar o comprovante por aqui mesmo que já emito seu voucher da Luxo Varanda de 24/12 a 27/12 com seu pet incluso.",
    notes: [
      {
        id: "n-3",
        text: "Vai viajar com um cachorro porte pequeno (taxa pet R$ 80).",
        date: "06 Dez, 2026",
      },
    ],
    context: {
      checkIn: "24/12",
      checkOut: "27/12",
      guests: "3 adultos",
      roomType: "Luxo Varanda",
      stage: "Aguardando Pagamento",
      tags: ["Quente", "Natal", "Pet Friendly"],
    },
    messages: [
      {
        id: "m-4",
        sender: "guest",
        text: "Pode enviar o Pix da Luxo Varanda de 24/12 a 27/12 para 3 adultos e 1 pet pequeno?",
        timestamp: "12:15",
      },
    ],
  },
];

const AVATAR_COLORS = [
  "bg-[#8B7CFF] text-white",
  "bg-sky-500 text-white",
  "bg-emerald-500 text-white",
  "bg-amber-500 text-white",
  "bg-rose-500 text-white",
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function fillTemplateVariables(
  body: string,
  conv: Conversation,
  settings: HotelSettings
): string {
  return body
    .replaceAll("{{nome}}", conv.guestName.split(" ")[0] || conv.guestName)
    .replaceAll("{{hotel}}", settings.hotelName)
    .replaceAll("{{quarto}}", conv.context.roomType ?? "categoria escolhida")
    .replaceAll("{{checkin}}", conv.context.checkIn ?? "a definir")
    .replaceAll("{{checkout}}", conv.context.checkOut ?? "a definir")
    .replaceAll("{{pix}}", settings.pixKey)
    .replaceAll("{{hora_checkin}}", settings.checkInTime)
    .replaceAll("{{hora_checkout}}", settings.checkOutTime);
}

export function downloadFile(
  filename: string,
  content: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function escapeCsvCell(value: string | number): string {
  return `"${String(value).replaceAll('"', '""')}"`;
}
