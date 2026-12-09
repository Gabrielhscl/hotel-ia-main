"use client";

import { useMemo, useState } from "react";
import { Building2, Handshake, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/ai-service";
import {
  type CommissionEntry,
  type CompanyPartner,
  type GuestProfile,
} from "@/lib/modules-config";

interface PartnersModuleProps {
  companies: CompanyPartner[];
  commissions: CommissionEntry[];
  guests: GuestProfile[];
  onUpdateCompanies: (
    updater: (prev: CompanyPartner[]) => CompanyPartner[]
  ) => void;
  onUpdateCommissions: (
    updater: (prev: CommissionEntry[]) => CommissionEntry[]
  ) => void;
}

export function PartnersModule({
  companies,
  commissions,
  guests,
  onUpdateCompanies,
  onUpdateCommissions,
}: PartnersModuleProps) {
  // Novo Convênio / Parceiro
  const [name, setName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] =
    useState<CompanyPartner["type"]>("Empresa Conveniada");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [fixedRate, setFixedRate] = useState("");
  const [commissionPercent, setCommissionPercent] = useState("0");
  const [billingType, setBillingType] =
    useState<CompanyPartner["billingType"]>("Faturado (Boleto)");

  // Nova Comissão
  const [comPartnerId, setComPartnerId] = useState(companies[0]?.id ?? "");
  const [comGuestName, setComGuestName] = useState("");
  const [comCheckIn, setComCheckIn] = useState("");
  const [comTotal, setComTotal] = useState("1000");

  const commissionStats = useMemo(() => {
    const pending = commissions
      .filter((c) => c.status === "Pendente")
      .reduce((acc, c) => acc + c.commissionValue, 0);
    const paid = commissions
      .filter((c) => c.status === "Pago")
      .reduce((acc, c) => acc + c.commissionValue, 0);
    return { pending, paid };
  }, [commissions]);

  const handleAddCompany = () => {
    if (!name.trim()) return;
    const created: CompanyPartner = {
      id: `comp-${Date.now()}`,
      name: name.trim(),
      cnpj: cnpj.trim(),
      contactName: contactName.trim() || "Comercial",
      phone: phone.trim(),
      email: "",
      type,
      discountPercent: Math.max(0, Number(discountPercent) || 0),
      fixedRate: fixedRate ? Math.max(0, Number(fixedRate)) : undefined,
      commissionPercent: Math.max(0, Number(commissionPercent) || 0),
      billingType,
    };
    onUpdateCompanies((prev) => [created, ...prev]);
    setName("");
    setCnpj("");
    setContactName("");
    setPhone("");
    setFixedRate("");
  };

  const handleAddCommission = () => {
    const partner = companies.find((c) => c.id === comPartnerId);
    const total = Number(comTotal);
    if (!partner || !comGuestName.trim() || Number.isNaN(total) || total <= 0) {
      return;
    }
    const pct = partner.commissionPercent || 10;
    const entry: CommissionEntry = {
      id: `com-${Date.now()}`,
      partnerId: partner.id,
      guestName: comGuestName.trim(),
      checkIn: comCheckIn.trim() || "A definir",
      reservationTotal: total,
      commissionPercent: pct,
      commissionValue: (total * pct) / 100,
      status: "Pendente",
    };
    onUpdateCommissions((prev) => [entry, ...prev]);
    setComGuestName("");
    setComCheckIn("");
  };

  return (
    <main className="flex flex-1 justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        {/* Coluna Esquerda: Cadastrar Empresa Conveniada / Agência */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddCompany();
          }}
          className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
              <Building2 className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Novo Convênio / Parceiro
              </h2>
              <p className="text-[11px] text-[#8E8D9A]">
                Empresas conveniadas, agências e guias
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl bg-[#F7F8FC] p-4">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Razão Social / Nome da Agência *"
              className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder="CNPJ"
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="WhatsApp"
                className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
              />
            </div>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Contato responsável"
              className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
            />

            <div className="grid grid-cols-2 gap-1.5">
              {(["Empresa Conveniada", "Agência / Guia"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "rounded-xl py-2 text-[11px] font-semibold",
                    type === t
                      ? "bg-[#8B7CFF] text-white"
                      : "bg-white text-[#5B5A68]"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#8E8D9A]">
                  Desc. (%)
                </label>
                <input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="h-8 w-full rounded-xl bg-white px-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#8E8D9A]">
                  Tarifa Fixa
                </label>
                <input
                  type="number"
                  value={fixedRate}
                  onChange={(e) => setFixedRate(e.target.value)}
                  placeholder="Opcional"
                  className="h-8 w-full rounded-xl bg-white px-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-[#8E8D9A]">
                  Comis. (%)
                </label>
                <input
                  type="number"
                  value={commissionPercent}
                  onChange={(e) => setCommissionPercent(e.target.value)}
                  className="h-8 w-full rounded-xl bg-white px-2 text-xs outline-none"
                />
              </div>
            </div>

            <select
              value={billingType}
              onChange={(e) =>
                setBillingType(e.target.value as CompanyPartner["billingType"])
              }
              className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
            >
              <option value="Faturado (Boleto)">Faturado (Boleto)</option>
              <option value="Pix / Cartão no Check-in">
                Pix / Cartão no Check-in
              </option>
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#8B7CFF] py-2.5 text-xs font-semibold text-white hover:bg-[#7A6AF5]"
          >
            <Plus className="size-4" />
            Salvar Convênio / Parceiro
          </button>
        </form>

        {/* Coluna Direita: Lista de Convênios + Controle de Comissões */}
        <div className="space-y-5">
          {/* Convênios */}
          <div className="space-y-3 rounded-3xl bg-white p-6 shadow-xs">
            <h2 className="text-sm font-bold text-[#1D1C2B]">
              Empresas Conveniadas &amp; Parceiros ({companies.length})
            </h2>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {companies.map((comp) => {
                const linkedGuestsCount = guests.filter(
                  (g) => g.companyId === comp.id
                ).length;
                return (
                  <div
                    key={comp.id}
                    className="space-y-2 rounded-2xl bg-[#F7F8FC] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-[#F3F2FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#5749C9]">
                          {comp.type}
                        </span>
                        <p className="mt-1.5 text-xs font-bold text-[#1D1C2B]">
                          {comp.name}
                        </p>
                        <p className="text-[10px] text-[#8E8D9A]">
                          CNPJ: {comp.cnpj || "—"} • {comp.contactName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCompanies((prev) =>
                            prev.filter((c) => c.id !== comp.id)
                          )
                        }
                        className="text-[#9E9DA8] hover:text-rose-500"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                      {comp.discountPercent > 0 && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                          Desc: {comp.discountPercent}%
                        </span>
                      )}
                      {comp.fixedRate && (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[#1D1C2B]">
                          Fixa: {formatBRL(comp.fixedRate)}
                        </span>
                      )}
                      {comp.commissionPercent > 0 && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                          Comissão: {comp.commissionPercent}%
                        </span>
                      )}
                      <span className="rounded-full bg-white px-2 py-0.5 text-[#5B5A68]">
                        {linkedGuestsCount} hóspede(s) vinculado(s)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comissões */}
          <div className="space-y-4 rounded-3xl bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Handshake className="size-5 text-[#8B7CFF]" />
                <h2 className="text-sm font-bold text-[#1D1C2B]">
                  Controle de Comissões
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-700">
                  Pendente: {formatBRL(commissionStats.pending)}
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
                  Pago: {formatBRL(commissionStats.paid)}
                </span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddCommission();
              }}
              className="grid grid-cols-1 gap-2 rounded-2xl bg-[#F7F8FC] p-3.5 sm:grid-cols-5"
            >
              <select
                value={comPartnerId}
                onChange={(e) => setComPartnerId(e.target.value)}
                className="h-9 rounded-xl bg-white px-2.5 text-xs outline-none sm:col-span-2"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.commissionPercent || 10}%)
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={comGuestName}
                onChange={(e) => setComGuestName(e.target.value)}
                placeholder="Hóspede indicado"
                className="h-9 rounded-xl bg-white px-2.5 text-xs outline-none"
              />
              <input
                type="number"
                value={comTotal}
                onChange={(e) => setComTotal(e.target.value)}
                placeholder="Total reserva (R$)"
                className="h-9 rounded-xl bg-white px-2.5 text-xs outline-none"
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-[#1D1C2B] text-xs font-semibold text-white hover:bg-[#2E2C42]"
              >
                Lançar
              </button>
            </form>

            <div className="space-y-2">
              {commissions.map((entry) => {
                const partner = companies.find((c) => c.id === entry.partnerId);
                return (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F8FC] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#1D1C2B]">
                        {partner?.name ?? "Parceiro"} — {entry.guestName}
                      </p>
                      <p className="text-[11px] text-[#6E6D7A]">
                        Reserva: {formatBRL(entry.reservationTotal)} •{" "}
                        {entry.commissionPercent}% ={" "}
                        <strong className="text-[#5749C9]">
                          {formatBRL(entry.commissionValue)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCommissions((prev) =>
                            prev.map((c) =>
                              c.id === entry.id
                                ? {
                                    ...c,
                                    status:
                                      c.status === "Pago" ? "Pendente" : "Pago",
                                  }
                                : c
                            )
                          )
                        }
                        className={cn(
                          "rounded-full px-3 py-1 text-[11px] font-semibold",
                          entry.status === "Pago"
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-100 text-amber-800"
                        )}
                      >
                        {entry.status}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCommissions((prev) =>
                            prev.filter((c) => c.id !== entry.id)
                          )
                        }
                        className="flex size-7 items-center justify-center rounded-full bg-white text-[#9E9DA8] hover:text-rose-500"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
