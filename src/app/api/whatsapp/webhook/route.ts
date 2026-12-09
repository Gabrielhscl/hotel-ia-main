import { NextResponse } from "next/server";
import {
  extractContextFromText,
  generateAIReply,
  getNowTime,
} from "@/lib/ai-service";
import {
  getHotelStore,
  sendEvolutionTextMessage,
} from "@/lib/whatsapp-store";

interface IncomingWebhookPayload {
  event?: string;
  session?: string;
  payload?: {
    id?: string;
    from?: string;
    fromMe?: boolean;
    body?: string;
    _data?: { notifyName?: string };
  };
  data?: {
    key?: {
      remoteJid?: string;
      fromMe?: boolean;
      id?: string;
    };
    pushName?: string;
    message?: {
      conversation?: string;
      extendedTextMessage?: { text?: string };
    };
  };
}

const globalForDedup = globalThis as unknown as {
  __hotelProcessedMsgIds?: Set<string>;
};

function getProcessedIds(): Set<string> {
  if (!globalForDedup.__hotelProcessedMsgIds) {
    globalForDedup.__hotelProcessedMsgIds = new Set<string>();
  }
  return globalForDedup.__hotelProcessedMsgIds;
}

function markAsProcessed(id: string): boolean {
  const set = getProcessedIds();
  if (set.has(id)) return false;
  set.add(id);
  // Mantém o Set leve na memória (últimos 500 IDs)
  if (set.size > 500) {
    const first = set.values().next().value;
    if (first) set.delete(first);
  }
  return true;
}

async function sendWahaText(
  baseUrl: string,
  apiKey: string,
  session: string,
  chatId: string,
  text: string
) {
  const cleanUrl = baseUrl.replace(/\/+$/, "");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey.trim()) headers["X-Api-Key"] = apiKey.trim();

  await fetch(`${cleanUrl}/api/sendText`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      session: session || "default",
      chatId,
      text,
    }),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as IncomingWebhookPayload;
    const store = getHotelStore();

    let source: "waha" | "evolution" | null = null;
    let messageId = "";
    let remoteJid = "";
    let text = "";
    let guestName = "Hóspede WhatsApp";
    let fromMe = false;

    // 1. Formato WAHA
    if (body.event === "message" && body.payload) {
      source = "waha";
      messageId = body.payload.id || "";
      remoteJid = body.payload.from || "";
      text = (body.payload.body || "").trim();
      fromMe = Boolean(body.payload.fromMe);
      guestName =
        body.payload._data?.notifyName ||
        remoteJid.replace(/@.+$/, "") ||
        "Hóspede WhatsApp";
    }
    // 2. Formato Evolution API
    else if (
      (body.event === "messages.upsert" || body.event === "MESSAGES_UPSERT") &&
      body.data
    ) {
      source = "evolution";
      messageId = body.data.key?.id || "";
      remoteJid = body.data.key?.remoteJid || "";
      fromMe = Boolean(body.data.key?.fromMe);
      text = (
        body.data.message?.conversation ||
        body.data.message?.extendedTextMessage?.text ||
        ""
      ).trim();
      guestName =
        body.data.pushName ||
        remoteJid.replace(/@.+$/, "") ||
        "Hóspede WhatsApp";
    }

    if (
      !source ||
      !remoteJid ||
      !text ||
      fromMe ||
      remoteJid.includes("@g.us") ||
      remoteJid.includes("status@broadcast")
    ) {
      return NextResponse.json({ ignored: true });
    }

    // Trava de duplicidade: ignora se o mesmo ID já foi processado
    const dedupKey = messageId || `${remoteJid}:${text}`;
    if (!markAsProcessed(dedupKey)) {
      return NextResponse.json({ ignored: true, reason: "duplicate" });
    }

    const phone = remoteJid.replace(/@.+$/, "");
    let conv = store.conversations.find((c) => c.remoteJid === remoteJid);

    if (!conv) {
      conv = {
        id: `wa-${phone}`,
        remoteJid,
        guestName,
        phone: `+${phone}`,
        aiEnabled: true,
        context: {
          stage: "Novo Lead",
          tags: ["WhatsApp"],
        },
        messages: [],
      };
      store.conversations.unshift(conv);
    }

    conv.messages.push({
      id: `m-${Date.now()}`,
      sender: "guest",
      text,
      timestamp: getNowTime(),
    });
    conv.context = extractContextFromText(text, conv.context);

    if (conv.aiEnabled) {
      try {
        const { reply, providerLabel } = await generateAIReply(
          store.aiConfig,
          conv.messages.map((m) => ({ sender: m.sender, text: m.text })),
          conv.context
        );

        conv.messages.push({
          id: `m-${Date.now() + 1}`,
          sender: "ai",
          text: reply,
          timestamp: getNowTime(),
          providerLabel,
        });

        if (source === "waha") {
          await sendWahaText(
            store.evolution.baseUrl,
            store.evolution.apiKey,
            body.session || store.evolution.instanceName || "default",
            remoteJid,
            reply
          );
        } else {
          await sendEvolutionTextMessage(store.evolution, remoteJid, reply);
        }
      } catch (aiErr) {
        console.error("[Webhook IA Error]", aiErr);
      }
    }

    // Sempre retorna 200 para impedir que o WAHA fique reenviando a mesma mensagem
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Webhook Parse Error]", err);
    return NextResponse.json({ ok: false, ignored: true });
  }
}
