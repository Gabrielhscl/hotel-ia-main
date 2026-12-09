"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  QrCode,
  RefreshCw,
  Unplug,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type WhatsAppProvider = "waha" | "evolution";

interface WhatsAppModuleProps {
  waProvider: WhatsAppProvider;
  whatsappStatus: "disconnected" | "qr_ready" | "connected";
  evolutionUrl: string;
  evolutionApiKey: string;
  instanceName: string;
  qrCodeBase64: string | null;
  waLoading: boolean;
  waError: string | null;
  webhookUrl: string;
  onChangeWaProvider: (p: WhatsAppProvider) => void;
  onChangeEvolutionUrl: (v: string) => void;
  onChangeEvolutionApiKey: (v: string) => void;
  onChangeInstanceName: (v: string) => void;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export function WhatsAppModule({
  waProvider,
  whatsappStatus,
  evolutionUrl,
  evolutionApiKey,
  instanceName,
  qrCodeBase64,
  waLoading,
  waError,
  webhookUrl,
  onChangeWaProvider,
  onChangeEvolutionUrl,
  onChangeEvolutionApiKey,
  onChangeInstanceName,
  onConnect,
  onDisconnect,
}: WhatsAppModuleProps) {
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  return (
    <main className="flex flex-1 items-center justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-4xl grid-cols-1 gap-6 rounded-3xl bg-white p-7 shadow-xs md:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
              <QrCode className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1D1C2B]">
                Conexão WhatsApp
              </h2>
              <p className="text-xs text-[#8E8D9A]">
                Escolha entre WAHA ou Evolution API
              </p>
            </div>
          </div>

          {/* Seletor WAHA vs Evolution */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F5F6FA] p-1">
            <button
              type="button"
              onClick={() => onChangeWaProvider("waha")}
              className={cn(
                "rounded-xl py-2 text-xs font-semibold transition-all",
                waProvider === "waha"
                  ? "bg-[#1D1C2B] text-white shadow-xs"
                  : "text-[#6E6D7A] hover:text-[#1D1C2B]"
              )}
            >
              WAHA (Recomendado)
            </button>
            <button
              type="button"
              onClick={() => onChangeWaProvider("evolution")}
              className={cn(
                "rounded-xl py-2 text-xs font-semibold transition-all",
                waProvider === "evolution"
                  ? "bg-[#1D1C2B] text-white shadow-xs"
                  : "text-[#6E6D7A] hover:text-[#1D1C2B]"
              )}
            >
              Evolution API
            </button>
          </div>

          {waError && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-600">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{waError}</span>
            </div>
          )}

          <div className="space-y-3 rounded-2xl bg-[#F7F8FC] p-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                {waProvider === "waha"
                  ? "URL do WAHA"
                  : "URL da Evolution API"}
              </label>
              <input
                type="text"
                value={evolutionUrl}
                onChange={(e) => onChangeEvolutionUrl(e.target.value)}
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                {waProvider === "waha"
                  ? "WAHA API Key (opcional)"
                  : "Global API Key"}
              </label>
              <input
                type="password"
                value={evolutionApiKey}
                onChange={(e) => onChangeEvolutionApiKey(e.target.value)}
                placeholder={
                  waProvider === "waha"
                    ? "Ex.: hotelai123"
                    : "Sua apikey da Evolution"
                }
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5B5A68]">
                {waProvider === "waha"
                  ? "Sessão WAHA (Core usa 'default')"
                  : "Nome da Instância"}
              </label>
              <input
                type="text"
                value={instanceName}
                onChange={(e) => onChangeInstanceName(e.target.value)}
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-[#8B7CFF]/30"
              />
            </div>
          </div>

          <div className="space-y-1.5 rounded-2xl bg-[#F7F8FC] p-3.5">
            <span className="block text-[11px] font-medium text-[#5B5A68]">
              Webhook configurado no Docker
            </span>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#1D1C2B]">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex size-8 items-center justify-center rounded-lg bg-white text-[#5B5A68] shadow-xs hover:text-[#1D1C2B]"
              >
                {copiedWebhook ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {whatsappStatus !== "connected" ? (
              <button
                type="button"
                disabled={waLoading}
                onClick={() => void onConnect()}
                className="inline-flex items-center gap-2 rounded-full bg-[#8B7CFF] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#7A6AF5] disabled:opacity-50"
              >
                {waLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <QrCode className="size-4" />
                )}
                {whatsappStatus === "qr_ready"
                  ? "Atualizar QR Code"
                  : "Gerar QR Code Real"}
              </button>
            ) : (
              <button
                type="button"
                disabled={waLoading}
                onClick={() => void onDisconnect()}
                className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-rose-600"
              >
                <Unplug className="size-4" />
                Desconectar
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F7F8FC] p-6 text-center">
          {whatsappStatus === "disconnected" && (
            <div className="space-y-2">
              <QrCode className="mx-auto size-12 text-[#B8B7C4]" />
              <p className="text-sm font-semibold text-[#1D1C2B]">
                WhatsApp desconectado
              </p>
              <p className="text-xs text-[#8E8D9A]">
                Selecione {waProvider === "waha" ? "WAHA" : "Evolution API"} e
                clique em Gerar QR Code Real.
              </p>
            </div>
          )}

          {whatsappStatus === "qr_ready" && qrCodeBase64 && (
            <div className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrCodeBase64}
                alt="QR Code WhatsApp"
                className="mx-auto size-56 rounded-2xl bg-white p-3 shadow-xs"
              />
              <p className="text-xs font-semibold text-[#1D1C2B]">
                Escaneie no WhatsApp &gt; Aparelhos conectados
              </p>
              <p className="inline-flex items-center gap-1.5 text-[11px] text-[#8E8D9A]">
                <RefreshCw className="size-3 animate-spin" />
                Aguardando leitura...
              </p>
            </div>
          )}

          {whatsappStatus === "connected" && (
            <div className="space-y-2">
              <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
              <p className="text-sm font-bold text-emerald-600">
                WhatsApp Conectado!
              </p>
              <p className="text-xs text-[#5B5A68]">
                Sessão <strong>{instanceName}</strong> ativa via{" "}
                <strong>{waProvider === "waha" ? "WAHA" : "Evolution"}</strong>.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
