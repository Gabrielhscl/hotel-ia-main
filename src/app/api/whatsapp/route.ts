import { NextResponse } from "next/server";
import { type AIConfig } from "@/lib/ai-service";
import {
  getHotelStore,
  sendEvolutionTextMessage,
} from "@/lib/whatsapp-store";

type WaProvider = "waha" | "evolution";

interface WhatsAppActionBody {
  action:
    | "connect"
    | "disconnect"
    | "save-config"
    | "send"
    | "send-media"
    | "toggle-ai";
  waProvider?: WaProvider;
  baseUrl?: string;
  apiKey?: string;
  instanceName?: string;
  aiConfig?: Partial<AIConfig>;
  number?: string;
  text?: string;
  media?: string;
  caption?: string;
  conversationId?: string;
  aiEnabled?: boolean;
}

interface EvolutionConnectResponse {
  base64?: string;
  qrcode?: { base64?: string };
  instance?: { state?: string };
  state?: string;
}

let activeWaProvider: WaProvider = "waha";

function normalizeQrBase64(raw?: string): string | null {
  if (!raw) return null;
  if (raw.startsWith("data:image")) return raw;
  return `data:image/png;base64,${raw}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function wahaHeaders(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey.trim()) headers["X-Api-Key"] = apiKey.trim();
  return headers;
}

function formatWahaChatId(rawNumber: string): string {
  if (rawNumber.includes("@")) return rawNumber;
  const digits = rawNumber.replace(/\D/g, "");
  return `${digits}@c.us`;
}

export async function GET() {
  const store = getHotelStore();
  const { baseUrl, apiKey, instanceName } = store.evolution;

  let connectionState: "open" | "connecting" | "close" = "close";

  if (baseUrl && instanceName) {
    const cleanUrl = baseUrl.replace(/\/+$/, "");
    try {
      if (activeWaProvider === "waha") {
        const res = await fetch(
          `${cleanUrl}/api/sessions/${encodeURIComponent(instanceName)}`,
          { headers: wahaHeaders(apiKey), cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as { status?: string };
          const st = (data.status || "").toUpperCase();
          if (st === "WORKING") connectionState = "open";
          else if (st === "STARTING" || st === "SCAN_QR_CODE") {
            connectionState = "connecting";
          }
        }
      } else {
        const res = await fetch(
          `${cleanUrl}/instance/connectionState/${encodeURIComponent(
            instanceName
          )}`,
          { headers: { apikey: apiKey }, cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            instance?: { state?: string };
            state?: string;
          };
          const state = (data.instance?.state || data.state || "").toLowerCase();
          if (state === "open") connectionState = "open";
          else if (state === "connecting") connectionState = "connecting";
        }
      }
    } catch {
      // Servidor offline
    }
  }

  return NextResponse.json({
    connectionState,
    conversations: store.conversations,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WhatsAppActionBody;
    const store = getHotelStore();

    if (body.waProvider) activeWaProvider = body.waProvider;

    if (body.action === "save-config") {
      if (body.aiConfig) {
        store.aiConfig = { ...store.aiConfig, ...body.aiConfig };
      }
      if (body.baseUrl !== undefined) store.evolution.baseUrl = body.baseUrl;
      if (body.apiKey !== undefined) store.evolution.apiKey = body.apiKey;
      if (body.instanceName !== undefined) {
        store.evolution.instanceName = body.instanceName;
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === "toggle-ai" && body.conversationId) {
      const target = store.conversations.find(
        (c) => c.id === body.conversationId
      );
      if (target && typeof body.aiEnabled === "boolean") {
        target.aiEnabled = body.aiEnabled;
      }
      return NextResponse.json({ ok: true });
    }

    if (body.baseUrl) store.evolution.baseUrl = body.baseUrl.trim();
    if (body.apiKey !== undefined) store.evolution.apiKey = body.apiKey.trim();
    if (body.instanceName) {
      store.evolution.instanceName = body.instanceName.trim();
    }

    const cleanUrl = store.evolution.baseUrl.replace(/\/+$/, "");
    const { apiKey, instanceName } = store.evolution;

    // ENVIO DE TEXTO
    if (body.action === "send") {
      if (!body.number || !body.text) {
        return NextResponse.json(
          { error: "Número e texto são obrigatórios." },
          { status: 400 }
        );
      }

      if (activeWaProvider === "waha") {
        const res = await fetch(`${cleanUrl}/api/sendText`, {
          method: "POST",
          headers: wahaHeaders(apiKey),
          body: JSON.stringify({
            session: instanceName || "default",
            chatId: formatWahaChatId(body.number),
            text: body.text,
          }),
        });
        if (!res.ok) {
          const errText = await res.text();
          return NextResponse.json(
            { error: `Erro WAHA (${res.status}): ${errText.slice(0, 140)}` },
            { status: res.status }
          );
        }
        return NextResponse.json({ ok: true });
      }

      await sendEvolutionTextMessage(store.evolution, body.number, body.text);
      return NextResponse.json({ ok: true });
    }

    // ENVIO DE IMAGEM
    if (body.action === "send-media") {
      if (!body.number || !body.media) {
        return NextResponse.json(
          { error: "Número e mídia são obrigatórios." },
          { status: 400 }
        );
      }

      if (activeWaProvider === "waha") {
        const isUrl = body.media.startsWith("http");
        const res = await fetch(`${cleanUrl}/api/sendImage`, {
          method: "POST",
          headers: wahaHeaders(apiKey),
          body: JSON.stringify({
            session: instanceName || "default",
            chatId: formatWahaChatId(body.number),
            caption: body.caption || "",
            file: isUrl
              ? { mimetype: "image/jpeg", url: body.media }
              : {
                  mimetype: "image/jpeg",
                  data: body.media.replace(/^data:image\/\w+;base64,/, ""),
                },
          }),
        });
        if (!res.ok) {
          const errText = await res.text();
          return NextResponse.json(
            { error: `Erro WAHA mídia (${res.status}): ${errText.slice(0, 140)}` },
            { status: res.status }
          );
        }
        return NextResponse.json({ ok: true });
      }

      const number = body.number.replace(/@s\.whatsapp\.net$/i, "");
      const res = await fetch(
        `${cleanUrl}/message/sendMedia/${encodeURIComponent(instanceName)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: apiKey },
          body: JSON.stringify({
            number,
            mediatype: "image",
            media: body.media,
            caption: body.caption || "",
          }),
        }
      );
      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json(
          { error: `Erro Evolution (${res.status}): ${errText.slice(0, 140)}` },
          { status: res.status }
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (!cleanUrl || !instanceName) {
      return NextResponse.json(
        { error: "Informe a URL da API e o nome da sessão/instância." },
        { status: 400 }
      );
    }

    // DESCONECTAR
    if (body.action === "disconnect") {
      if (activeWaProvider === "waha") {
        await fetch(
          `${cleanUrl}/api/sessions/${encodeURIComponent(instanceName)}/logout`,
          { method: "POST", headers: wahaHeaders(apiKey) }
        ).catch(() => null);
        return NextResponse.json({ status: "disconnected" });
      }

      await fetch(
        `${cleanUrl}/instance/logout/${encodeURIComponent(instanceName)}`,
        { method: "DELETE", headers: { apikey: apiKey } }
      );
      return NextResponse.json({ status: "disconnected" });
    }

    // CONECTAR / GERAR QR CODE
    if (body.action === "connect") {
      if (activeWaProvider === "waha") {
        // 1. Garante que a sessão existe e está iniciada
        await fetch(`${cleanUrl}/api/sessions`, {
          method: "POST",
          headers: wahaHeaders(apiKey),
          body: JSON.stringify({ name: instanceName, start: true }),
        }).catch(() => null);

        await fetch(
          `${cleanUrl}/api/sessions/${encodeURIComponent(instanceName)}/start`,
          { method: "POST", headers: wahaHeaders(apiKey) }
        ).catch(() => null);

        // 2. Aguarda o QR ficar pronto (até 5 tentativas)
        for (let attempt = 0; attempt < 5; attempt++) {
          if (attempt > 0) await sleep(1500);

          const statusRes = await fetch(
            `${cleanUrl}/api/sessions/${encodeURIComponent(instanceName)}`,
            { headers: wahaHeaders(apiKey), cache: "no-store" }
          );
          if (statusRes.ok) {
            const stData = (await statusRes.json()) as { status?: string };
            if ((stData.status || "").toUpperCase() === "WORKING") {
              return NextResponse.json({ status: "connected", qrCode: null });
            }
          }

          const qrRes = await fetch(
            `${cleanUrl}/api/${encodeURIComponent(instanceName)}/auth/qr?format=image`,
            { headers: wahaHeaders(apiKey), cache: "no-store" }
          );

          if (qrRes.ok) {
            const contentType = qrRes.headers.get("content-type") || "";
            if (contentType.includes("image")) {
              const buf = Buffer.from(await qrRes.arrayBuffer());
              return NextResponse.json({
                status: "qr_ready",
                qrCode: `data:image/png;base64,${buf.toString("base64")}`,
              });
            }
            const json = (await qrRes.json().catch(() => null)) as {
              data?: string;
              mimetype?: string;
            } | null;
            if (json?.data) {
              return NextResponse.json({
                status: "qr_ready",
                qrCode: `data:${json.mimetype || "image/png"};base64,${json.data}`,
              });
            }
          }
        }

        return NextResponse.json(
          {
            error:
              "O WAHA ainda está iniciando a sessão. Aguarde 5 segundos e clique novamente em Gerar QR Code Real.",
          },
          { status: 502 }
        );
      }

      // FLUXO EVOLUTION API (mantido)
      const createRes = await fetch(`${cleanUrl}/instance/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: apiKey },
        body: JSON.stringify({
          instanceName,
          integration: "WHATSAPP-BAILEYS",
          qrcode: true,
        }),
      }).catch(() => null);

      if (createRes?.ok) {
        const createData = (await createRes
          .json()
          .catch(() => null)) as EvolutionConnectResponse | null;
        const qr = normalizeQrBase64(
          createData?.base64 || createData?.qrcode?.base64
        );
        if (qr) return NextResponse.json({ status: "qr_ready", qrCode: qr });
      }

      let lastData: EvolutionConnectResponse | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) await sleep(1500);
        const connectRes = await fetch(
          `${cleanUrl}/instance/connect/${encodeURIComponent(instanceName)}`,
          { method: "GET", headers: { apikey: apiKey }, cache: "no-store" }
        );
        if (!connectRes.ok) {
          const errText = await connectRes.text();
          return NextResponse.json(
            { error: `Erro Evolution (${connectRes.status}): ${errText.slice(0, 160)}` },
            { status: connectRes.status }
          );
        }
        const data = (await connectRes.json()) as EvolutionConnectResponse;
        lastData = data;
        const state = (data.instance?.state || data.state || "").toLowerCase();
        if (state === "open") {
          return NextResponse.json({ status: "connected", qrCode: null });
        }
        const qrCode = normalizeQrBase64(data.base64 || data.qrcode?.base64);
        if (qrCode) {
          return NextResponse.json({ status: "qr_ready", qrCode });
        }
      }

      return NextResponse.json(
        {
          error: `A Evolution API não retornou o QR Code em base64. Resposta: ${JSON.stringify(lastData).slice(0, 160)}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Não foi possível conectar à API de WhatsApp.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
