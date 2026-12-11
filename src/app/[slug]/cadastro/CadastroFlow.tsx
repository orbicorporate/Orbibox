"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LogoRedonda } from "@/components/ui/LogoRedonda";

function mascara(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function CadastroFlow({ businessId, slug, nome, logoUrl, origem }: { businessId: string; slug: string; nome: string; logoUrl: string | null; origem: string }) {
  const [nomeCli, setNomeCli] = useState("");
  const [fone, setFone] = useState("");
  const [aniv, setAniv] = useState("");
  const [aceite, setAceite] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<{ novo: boolean; visitas: number } | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro(null);
    setEnviando(true);
    const [dd, mm] = aniv.replace(/\D/g, "").length === 4 ? [Number(aniv.replace(/\D/g, "").slice(0, 2)), Number(aniv.replace(/\D/g, "").slice(2))] : [null, null];
    try {
      const r = await fetch("/api/cadastro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, origem, nome: nomeCli, whatsapp: fone, aceite, dia: dd, mes: mm }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setErro(j.error ?? "Não consegui salvar agora. Tenta de novo.");
      else setFeito({ novo: !!j.novo, visitas: j.visitas ?? 1 });
    } catch {
      setErro("Sem conexão agora. Tenta de novo.");
    } finally {
      setEnviando(false);
    }
  }

  const primeiro = nomeCli.trim().split(/\s+/)[0];
  return (
    <div className="min-h-dvh" style={{ background: "linear-gradient(160deg, #EAF0FF 0%, #F1ECFF 48%, #E6F7F0 100%)" }}>
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pb-10 pt-10">
      <div className="flex flex-col items-center text-center">
        {logoUrl && <LogoRedonda src={logoUrl} className="h-[72px] w-[72px]" />}
        <h1 className="mt-4 font-[family-name:var(--font-manrope)] text-[26px] font-medium tracking-[-0.02em]">
          {feito ? (feito.novo ? `Pronto, ${primeiro}!` : `Bom te ver de novo, ${primeiro}!`) : "Receba novidades"}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-text-secondary">
          {feito
            ? `Seu cadastro em ${nome} está feito.${aceite ? " Você vai receber novidades pelo WhatsApp." : ""}`
            : `Deixe seu contato em 10 segundos e fique por dentro das novidades de ${nome}.`}
        </p>
      </div>

      {feito ? (
        <Link href={`/${slug}`} className="mt-8 rounded-full bg-button-primary px-5 py-3.5 text-center text-[15px] font-medium text-white">
          Ver o Orbibox de {nome}
        </Link>
      ) : (
        <form onSubmit={enviar} className="mt-8 flex flex-col gap-3 rounded-[28px] bg-white/70 p-5 ring-1 ring-white/70 backdrop-blur-xl">
          <label className="text-[13px] font-medium">
            Seu nome
            <input value={nomeCli} onChange={(e) => setNomeCli(e.target.value)} autoComplete="given-name" maxLength={80} required
              className="mt-1 w-full rounded-2xl bg-white px-4 py-3.5 text-[16px] outline-none ring-1 ring-black/[0.07] focus:ring-2 focus:ring-black/20" />
          </label>
          <label className="text-[13px] font-medium">
            Seu WhatsApp
            <input value={fone} onChange={(e) => setFone(mascara(e.target.value))} inputMode="tel" autoComplete="tel-national" placeholder="(11) 90000-0000" required
              className="mt-1 w-full rounded-2xl bg-white px-4 py-3.5 text-[16px] outline-none ring-1 ring-black/[0.07] focus:ring-2 focus:ring-black/20" />
          </label>
          <label className="text-[13px] font-medium">
            Aniversário (opcional)
            <input value={aniv} onChange={(e) => { const d = e.target.value.replace(/\D/g, "").slice(0, 4); setAniv(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d); }} inputMode="numeric" placeholder="DD/MM"
              className="mt-1 w-full rounded-2xl bg-white px-4 py-3.5 text-[16px] outline-none ring-1 ring-black/[0.07] focus:ring-2 focus:ring-black/20" />
          </label>
          <label className="mt-1 flex items-start gap-3 text-[13.5px] leading-snug text-text-secondary">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-black" />
            <span>Quero receber novidades e promoções de {nome} pelo WhatsApp. Posso sair quando quiser.</span>
          </label>
          {erro && <p role="alert" className="text-[13.5px] text-red-600">{erro}</p>}
          <button type="submit" disabled={enviando} className="mt-2 rounded-full bg-button-primary px-5 py-3.5 text-[15px] font-medium text-white disabled:opacity-50">
            {enviando ? "Salvando..." : "Quero receber"}
          </button>
          <p className="text-center text-[12px] text-text-tertiary">Usamos seus dados só para {nome} falar com você. Veja a <Link href="/privacidade" className="underline">política de privacidade</Link>.</p>
        </form>
      )}
    </main>
    </div>
  );
}
