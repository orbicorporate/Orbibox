"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatFone } from "@/lib/utils";

type Cliente = { id: string; name: string | null; whatsapp: string; motivo: string };
type Ciclo = Record<string, Cliente[]> & { sem_aceite?: unknown };

const ICONES: Record<string, string> = {
  aniversariantes: "M4 20h16M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6M12 12V9M12 9c-1 0-1.5-.8-1.5-1.5S12 5 12 5s1.5 1.8 1.5 2.5S13 9 12 9z",
  novos: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z",
  fieis: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  em_risco: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2",
  perdidos: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5",
};

function Icone({ id, cor, tam = 22 }: { id: string; cor: string; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONES[id]} />
    </svg>
  );
}

const FASES = [
  {
    id: "aniversariantes",
    label: "Aniversariantes da semana",
    criterio: "Fazem aniversário nos próximos 7 dias",
    cor: "#111318",
    msg: "Oi, {nome}! Parabéns pelo seu aniversário! O {negocio} deseja um dia muito especial para você. Vem comemorar com a gente. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "novos",
    label: "Novos clientes",
    criterio: "Vieram pela primeira vez há poucos dias",
    cor: "#0B8A5F",
    msg: "Oi, {nome}! Obrigado pela visita ao {negocio}, foi um prazer receber você. Se precisar de qualquer coisa, é só chamar por aqui. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "fieis",
    label: "Clientes fiéis",
    criterio: "Voltam sempre, 3 visitas ou mais",
    cor: "#C8102E",
    msg: "Oi, {nome}! Você é de casa no {negocio} e a gente adora isso. Obrigado pela confiança! Quando vier de novo, é só avisar por aqui. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "em_risco",
    label: "Em risco de sumir",
    criterio: "Não aparecem há mais de 30 dias",
    cor: "#0B8A5F",
    msg: "Oi, {nome}! Faz um tempinho que você não aparece no {negocio} e a gente sentiu sua falta. Que tal voltar essa semana? Estamos te esperando. Para não receber mais mensagens, responda SAIR.",
  },
  {
    id: "perdidos",
    label: "Há muito tempo sem vir",
    criterio: "Não aparecem há mais de 60 dias",
    cor: "#C8102E",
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
          <div className="grid grid-cols-2 gap-2">
            {comGente.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => { setAberto(f.id); setMensagem(f.msg); setEnviados(new Set()); }}
                className="flex min-h-[112px] cursor-pointer flex-col justify-between rounded-[22px] bg-white p-4 text-left ring-1 ring-black/[0.07] active:scale-[.97]"
              >
                <span className="flex items-start justify-between">
                  <Icone id={f.id} cor={f.cor} />
                  <span className="text-[22px] font-medium leading-none tabular-nums" style={{ color: f.cor }}>{(dados[f.id] ?? []).filter((c) => !saiu.has(c.id)).length}</span>
                </span>
                <span>
                  <span className="block text-[14.5px] font-medium leading-tight">{f.label}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-text-secondary">{f.criterio}</span>
                </span>
              </button>
            ))}
          </div>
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
          <Icone id={fase.id} cor={fase.cor} tam={26} />
          <div>
            <p className="text-[16px] font-medium leading-tight">{fase.label}</p>
            <p className="text-[12.5px] text-text-tertiary">{lista.length} {lista.length === 1 ? "pessoa" : "pessoas"}</p>
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-[11.5px] font-medium uppercase tracking-wide text-text-secondary"><span className="h-2 w-2 rounded-full bg-[#C8102E]" />Mensagem (edite se quiser)</p>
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
          <p className="flex items-center gap-2 text-[11.5px] font-medium uppercase tracking-wide text-text-secondary"><span className="h-2 w-2 rounded-full bg-[#0B8A5F]" />Mandar um por um</p>
          <p className="text-[12px] font-medium text-[#0B8A5F]">{enviados.size} de {lista.length}</p>
        </div>
        {lista.map((c) => {
          const feito = enviados.has(c.id);
          return (
            <div key={c.id} className={`flex items-center gap-3 rounded-[20px] border border-divider bg-surface-white px-4 py-3 ${feito ? "opacity-55" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium">{c.name || formatFone(c.whatsapp)}</p>
                <p className="truncate text-[12px] text-text-tertiary">{c.motivo}</p>
                <button
                  type="button"
                  onClick={() => pediuParaSair(c)}
                  className="-mb-1 mt-0.5 cursor-pointer py-1.5 text-[12px] leading-none text-[#C8102E] underline"
                >
                  Pediu para sair
                </button>
              </div>
              <a
                href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(personalizar(mensagem, c.name))}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => marcarEnviado(c.id, fase.id)}
                className={`shrink-0 rounded-full px-4 py-2.5 text-[13px] font-medium ${feito ? "bg-surface-soft text-text-tertiary" : "bg-[#25D366] text-white"}`}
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
