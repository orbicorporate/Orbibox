"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatFone } from "@/lib/utils";

type Cliente = { id: string; name: string | null; whatsapp: string; motivo: string };
type Ciclo = Record<string, Cliente[]> & { sem_aceite?: unknown };

const FASES = [
  {
    id: "aniversariantes",
    label: "Aniversariantes da semana",
    criterio: "Fazem aniversário nos próximos 7 dias",
    cor: "#B4236B",
    fundo: "#FCE4F0",
    icone: "🎂",
    msg: "Oi, {nome}! Parabéns pelo seu aniversário! O {negocio} deseja um dia muito especial para você. Vem comemorar com a gente. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "novos",
    label: "Novos clientes",
    criterio: "Vieram pela primeira vez há poucos dias",
    cor: "#1F7A3D",
    fundo: "#DEF3E3",
    icone: "✦",
    msg: "Oi, {nome}! Obrigado pela visita ao {negocio}, foi um prazer receber você. Se precisar de qualquer coisa, é só chamar por aqui. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "fieis",
    label: "Clientes fiéis",
    criterio: "Voltam sempre, 3 visitas ou mais",
    cor: "#1D4ED8",
    fundo: "#E2EAFE",
    icone: "♥",
    msg: "Oi, {nome}! Você é de casa no {negocio} e a gente adora isso. Obrigado pela confiança! Quando vier de novo, é só avisar por aqui. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "em_risco",
    label: "Em risco de sumir",
    criterio: "Não aparecem há mais de 30 dias",
    cor: "#C2650A",
    fundo: "#FDEEDF",
    icone: "◷",
    msg: "Oi, {nome}! Faz um tempinho que você não aparece no {negocio} e a gente sentiu sua falta. Que tal voltar essa semana? Estamos te esperando. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "perdidos",
    label: "Há muito tempo sem vir",
    criterio: "Não aparecem há mais de 60 dias",
    cor: "#C0392B",
    fundo: "#FDE7E7",
    icone: "↺",
    msg: "Oi, {nome}! Faz tempo que a gente não se vê no {negocio}. Temos novidades e adoraríamos receber você de novo. Para não receber mais mensagens, responda SAIR.",
  },
] as const;

/**
 * Quem chamar hoje: separa quem cadastrou pelo QR em fases (novo, fiel, em
 * risco, perdido) e quem faz aniversário nesta semana. Só entra quem aceitou
 * receber mensagens. A mensagem sai do WhatsApp do dono, uma por vez, e quem
 * já recebeu some da lista por algumas semanas para ninguém ser chamado em
 * excesso.
 */
export function CicloClientes({ businessId, nomeNegocio }: { businessId: string; nomeNegocio: string }) {
  const [dados, setDados] = useState<Ciclo | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [enviados, setEnviados] = useState<Set<string>>(new Set());
  const [saiu, setSaiu] = useState<Set<string>>(new Set());

  useEffect(() => {
    const supabase = createClient();
    supabase.rpc("ciclo_clientes", { p_business_id: businessId }).then(({ data }) => {
      setDados((data ?? {}) as Ciclo);
    });
  }, [businessId]);

  function personalizar(base: string, nome: string | null) {
    const n = nome?.trim().split(" ")[0];
    const comNegocio = base.replace(/\{negocio\}/g, nomeNegocio);
    return n ? comNegocio.replace(/\{nome\}/g, n) : comNegocio.replace(/\{nome\}/g, "tudo bem").replace(/^Oi, tudo bem!/, "Oi!");
  }

  function marcarEnviado(clienteId: string, fase: string) {
    setEnviados((s) => new Set(s).add(clienteId));
    createClient().rpc("registrar_envio", { p_lead_id: clienteId, p_fase: fase });
  }

  function pediuParaSair(c: Cliente) {
    if (!window.confirm(`Tirar ${c.name || formatFone(c.whatsapp)} das mensagens? Ela não aparece mais nas listas, a menos que cadastre de novo e aceite.`)) return;
    setSaiu((s) => new Set(s).add(c.id));
    createClient().rpc("marcar_saida", { p_lead_id: c.id });
  }

  if (!dados) return <p className="mt-3 text-[13px] text-text-tertiary">Montando a lista de hoje…</p>;

  const fase = FASES.find((f) => f.id === aberto);
  const lista = (aberto ? dados[aberto] ?? [] : []).filter((c) => !saiu.has(c.id));
  const comGente = FASES.filter((f) => (dados[f.id] ?? []).some((c) => !saiu.has(c.id)));
  const semAceite = Number(dados.sem_aceite ?? 0);

  if (!fase) {
    return (
      <div className="mt-2 flex flex-col gap-2">
        {comGente.length === 0 ? (
          <p className="rounded-[22px] bg-surface-soft p-4 text-[14px] leading-relaxed text-text-secondary">
            Ninguém para chamar hoje. Conforme os clientes cadastrarem pelo QR e voltarem, eles aparecem aqui por fase.
          </p>
        ) : (
          comGente.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => { setAberto(f.id); setMensagem(f.msg); setEnviados(new Set()); }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-full border border-divider bg-surface-white p-2.5 pr-4 text-left active:scale-[0.99]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[18px]" style={{ backgroundColor: f.fundo, color: f.cor }}>{f.icone}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold leading-tight">{f.label}</span>
                <span className="mt-0.5 block truncate text-[12px] leading-snug text-text-secondary">{f.criterio}</span>
              </span>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums" style={{ color: f.cor }}>{dados[f.id].filter((c) => !saiu.has(c.id)).length}</span>
              <span className="shrink-0 text-text-tertiary">→</span>
            </button>
          ))
        )}
        {semAceite > 0 && (
          <p className="px-2 pt-1 text-[12.5px] leading-snug text-text-tertiary">
            {semAceite} {semAceite === 1 ? "cliente não aceitou" : "clientes não aceitaram"} mensagens e por isso não {semAceite === 1 ? "aparece" : "aparecem"} aqui.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2 flex flex-col gap-3">
      <button type="button" onClick={() => setAberto(null)} className="cursor-pointer self-start text-[13px] text-text-tertiary hover:underline">← Fases</button>

      <div className="rounded-[24px] border border-divider bg-surface-white p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[17px]" style={{ backgroundColor: fase.fundo, color: fase.cor }}>{fase.icone}</span>
          <div>
            <p className="text-[16px] font-semibold leading-tight">{fase.label}</p>
            <p className="text-[12.5px] text-text-tertiary">{lista.length} {lista.length === 1 ? "pessoa" : "pessoas"}</p>
          </div>
        </div>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">Mensagem (edite se quiser)</p>
        <textarea
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          rows={5}
          className="mt-1.5 w-full resize-none rounded-2xl border border-divider bg-surface-white px-4 py-3 text-[14px] leading-relaxed outline-none focus:border-on-background"
        />
        <p className="mt-1 text-[11.5px] text-text-tertiary">{"{nome}"} vira o nome de cada pessoa e {"{negocio}"} vira o nome do seu negócio.</p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">Mandar um por um</p>
          <p className="text-[11.5px] text-text-tertiary">{enviados.size} de {lista.length}</p>
        </div>
        {lista.map((c) => {
          const feito = enviados.has(c.id);
          return (
            <div key={c.id} className={`flex items-center gap-3 rounded-[20px] border border-divider bg-surface-white px-4 py-3 ${feito ? "opacity-55" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold">{c.name || formatFone(c.whatsapp)}</p>
                <p className="truncate text-[12px] text-text-tertiary">{c.motivo}</p>
              </div>
              <button
                type="button"
                onClick={() => pediuParaSair(c)}
                className="shrink-0 cursor-pointer text-[11.5px] leading-tight text-text-tertiary underline"
              >
                Pediu para sair
              </button>
              <a
                href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(personalizar(mensagem, c.name))}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => marcarEnviado(c.id, fase.id)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-semibold ${feito ? "bg-surface-soft text-text-tertiary" : "bg-[#25D366] text-white"}`}
              >
                {feito ? "Enviado ✓" : "☎ Mandar"}
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
