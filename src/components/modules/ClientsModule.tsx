"use client";

import { useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  Plus,
  Search,
  Trash2,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type CompanyPartner,
  getAvatarColor,
  getInitials,
  type GuestProfile,
} from "@/lib/modules-config";

interface ClientsModuleProps {
  guests: GuestProfile[];
  companies: CompanyPartner[];
  onUpdateGuests: (updater: (prev: GuestProfile[]) => GuestProfile[]) => void;
}

export function ClientsModule({
  guests,
  companies,
  onUpdateGuests,
}: ClientsModuleProps) {
  const [search, setSearch] = useState("");
  const [purposeFilter, setPurposeFilter] = useState<
    "Todos" | "A Trabalho" | "Lazer"
  >("Todos");

  // Formulário novo hóspede
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [travelPurpose, setTravelPurpose] = useState<"A Trabalho" | "Lazer">(
    "A Trabalho"
  );
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [preferences, setPreferences] = useState("");

  const filteredGuests = useMemo(() => {
    return guests.filter((g) => {
      if (purposeFilter !== "Todos" && g.travelPurpose !== purposeFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const comp = companies.find((c) => c.id === g.companyId);
        return (
          g.fullName.toLowerCase().includes(q) ||
          g.cpf.toLowerCase().includes(q) ||
          g.phone.toLowerCase().includes(q) ||
          (comp?.name.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [guests, companies, search, purposeFilter]);

  const handleAddGuest = () => {
    if (!fullName.trim()) return;
    const created: GuestProfile = {
      id: `guest-${Date.now()}`,
      fullName: fullName.trim(),
      cpf: cpf.trim(),
      phone: phone.trim(),
      email: email.trim(),
      travelPurpose,
      companyId: travelPurpose === "A Trabalho" ? companyId || undefined : undefined,
      preferences: preferences.trim() || undefined,
      staysCount: 1,
    };
    onUpdateGuests((prev) => [created, ...prev]);
    setFullName("");
    setCpf("");
    setPhone("");
    setEmail("");
    setPreferences("");
  };

  return (
    <main className="flex flex-1 justify-center overflow-y-auto px-6 pb-6">
      <div className="grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[350px_1fr]">
        {/* Cadastro de Novo Hóspede */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddGuest();
          }}
          className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-[#F3F2FF] text-[#6C5CE7]">
              <User className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1D1C2B]">
                Cadastrar Hóspede
              </h2>
              <p className="text-[11px] text-[#8E8D9A]">
                Associe hóspedes corporativos às empresas
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl bg-[#F7F8FC] p-4">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nome completo *"
              className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                placeholder="CPF"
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
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              className="h-9 w-full rounded-xl bg-white px-3 text-xs outline-none"
            />

            <div className="grid grid-cols-2 gap-1.5">
              {(["A Trabalho", "Lazer"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTravelPurpose(mode)}
                  className={cn(
                    "rounded-xl py-2 text-xs font-semibold transition-colors",
                    travelPurpose === mode
                      ? "bg-[#8B7CFF] text-white"
                      : "bg-white text-[#5B5A68]"
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>

            {travelPurpose === "A Trabalho" && (
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#8E8D9A]">
                  Empresa Associada
                </label>
                <select
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="h-9 w-full rounded-xl bg-white px-3 text-xs font-medium outline-none"
                >
                  <option value="">Sem empresa vinculada</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <textarea
              rows={2}
              value={preferences}
              onChange={(e) => setPreferences(e.target.value)}
              placeholder="Preferências (ex.: andar alto, NF para empresa...)"
              className="w-full rounded-xl bg-white p-2.5 text-xs outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#8B7CFF] py-2.5 text-xs font-semibold text-white hover:bg-[#7A6AF5]"
          >
            <Plus className="size-4" />
            Salvar Hóspede
          </button>
        </form>

        {/* Base de Hóspedes */}
        <div className="space-y-4 rounded-3xl bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#9E9DA8]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome, CPF, telefone ou empresa..."
                className="h-9 w-full rounded-xl bg-[#F5F6FA] pl-9 pr-3 text-xs outline-none"
              />
            </div>

            <div className="flex items-center gap-1">
              {(["Todos", "A Trabalho", "Lazer"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPurposeFilter(f)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold",
                    purposeFilter === f
                      ? "bg-[#1D1C2B] text-white"
                      : "bg-[#F5F6FA] text-[#5B5A68]"
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredGuests.map((guest) => {
              const linkedCompany = companies.find(
                (c) => c.id === guest.companyId
              );
              return (
                <div
                  key={guest.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-[#F7F8FC] p-4"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        getAvatarColor(guest.fullName)
                      )}
                    >
                      {getInitials(guest.fullName)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-bold text-[#1D1C2B]">
                          {guest.fullName}
                        </p>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                            guest.travelPurpose === "A Trabalho"
                              ? "bg-[#F3F2FF] text-[#5749C9]"
                              : "bg-emerald-50 text-emerald-700"
                          )}
                        >
                          {guest.travelPurpose === "A Trabalho" && (
                            <Briefcase className="size-2.5" />
                          )}
                          {guest.travelPurpose}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5B5A68]">
                          {guest.staysCount} hospedagem(ns)
                        </span>
                      </div>

                      <p className="text-[11px] text-[#5B5A68]">
                        {guest.phone} • CPF: {guest.cpf || "Não informado"} •{" "}
                        {guest.email || "Sem e-mail"}
                      </p>

                      {linkedCompany && (
                        <p className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1D1C2B]">
                          <Building2 className="size-3.5 text-[#8B7CFF]" />
                          {linkedCompany.name} ({linkedCompany.billingType})
                        </p>
                      )}

                      {guest.preferences && (
                        <p className="text-[11px] italic text-[#8E8D9A]">
                          &ldquo;{guest.preferences}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateGuests((prev) =>
                        prev.filter((g) => g.id !== guest.id)
                      )
                    }
                    className="flex size-8 items-center justify-center rounded-xl bg-white text-[#9E9DA8] hover:text-rose-500"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
