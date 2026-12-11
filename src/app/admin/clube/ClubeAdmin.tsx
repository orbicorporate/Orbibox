"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatFone } from "@/lib/utils";
import type { Database } from "@/lib/supabase/types";

type Config = Database["public"]["Tables"]["clube_config"]["Row"];
export type MembroLinha = { id: string; nome: string | null; whatsapp: string; token: string; status: string; validoAte: string | null; usos: number };
type Achado = { id: string; name: string | null; whatsapp: string };

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIAS_NOME = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const PADRAO = { ativo: false, nome: "Clube 2 por 1", usos_mes: 4, dias: [0, 1, 2, 3, 4, 5, 6], hora_inicio: "", hora_fim: "", datas_bloqueadas: [] as string[], regras: "" };
const campo = "min-h-[48px] w-full min-w-0 rounded-2xl bg-surface-soft px-4 text-[15px] outline-none focus:ring-2 focus:ring-black/15";
/** Data daqui a N dias (fora do componente, a leitura do relógio não entra na regra de pureza). */
const emDias = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Chave({ ligado, onClick, rotulo, dica }: { ligado: boolean; onClick: () => void; rotulo: string; dica: string }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} onClick={onClick} className="flex w-full items-center justify-between gap-3 rounded-[22px] bg-white p-4 text-left ring-1 ring-black/[0.07]">
      <span>
        <span className="block text-[15px] font-medium">{rotulo}</span>
        <span className="block text-[12.5px] text-text-secondary">{dica}</span>
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${ligado ? "bg-on-background" : "bg-surface-soft ring-1 ring-black/10"}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${ligado ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/** Configuração do clube, painel de custo e lista de membros. Membro entra por convite do dono. */
export function ClubeAdmin({ businessId, slug, nomeNegocio, appUrl, config, membros, painel }: {
  businessId: string; slug: string; nomeNegocio: string; appUrl: string; config: Config | null; membros: MembroLinha[];
  painel: { ativos: number; usos: number; custo: number; atendentes: [string, number][] };
}) {
  const router = useRouter();
  const [cfg, setCfg] = useState(() => config ? {
    ativo: config.ativo, nome: config.nome, usos_mes: config.usos_mes, dias: config.dias,
    hora_inicio: config.hora_inicio?.slice(0, 5) ?? "", hora_fim: config.hora_fim?.slice(0, 5) ?? "",
    datas_bloqueadas: config.datas_bloqueadas, regras: config.regras ?? "",
  } : PADRAO);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState<Achado[] | null>(null);
  const [prazo, setPrazo] = useState("0");
  const [novoNome, setNovoNome] = useState("");
  const [novoFone, setNovoFone] = useState("");
  const [novaData, setNovaData] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const muda = (p: Partial<typeof cfg>) => { setCfg((c) => ({ ...c, ...p })); setSalvo(false); };

  async function salvar(novoAtivo = cfg.ativo) {
    setSalvando(true); setErro(null);
    const { error } = await createClient().from("clube_config").upsert({
      business_id: businessId, ativo: novoAtivo, nome: cfg.nome.trim() || "Clube 2 por 1",
      usos_mes: Math.min(31, Math.max(1, Number(cfg.usos_mes) || 4)), dias: cfg.dias.length ? cfg.dias : [0, 1, 2, 3, 4, 5, 6],
      hora_inicio: cfg.hora_inicio || null, hora_fim: cfg.hora_inicio && cfg.hora_fim ? cfg.hora_fim : null,
      datas_bloqueadas: cfg.datas_bloqueadas, regras: cfg.regras.trim() || null, updated_at: new Date().toISOString(),
    });
    setSalvando(false);
    if (error) setErro("Não consegui salvar agora. Tente de novo."); else { setSalvo(true); router.refresh(); }
  }

  async function procurar() {
    const t = busca.replace(/[,()%]/g, " ").trim();
    if (t.length < 2) { setAchados(null); return; }
    const { data } = await createClient().from("leads").select("id, name, whatsapp").eq("business_id", businessId)
      .or(`name.ilike.%${t}%,whatsapp.ilike.%${t.replace(/\D/g, "") || t}%`).order("last_activity_at", { ascending: false }).limit(6);
    setAchados((data ?? []) as Achado[]);
  }

  function validade(): string | null {
    const dias = Number(prazo);
    if (!dias) return null;
    return emDias(dias);
  }

  async function adicionar(leadId: string) {
    setErro(null);
    const { error } = await createClient().from("clube_membros").upsert(
      { business_id: businessId, lead_id: leadId, origem: "convidado", status: "ativo", valido_ate: validade() },
      { onConflict: "business_id,lead_id" },
    );
    if (error) { setErro("Não consegui adicionar. Tente de novo."); return; }
    setBusca(""); setAchados(null); router.refresh();
  }

  async function adicionarNovo() {
    setErro(null);
    const { data: id, error } = await createClient().rpc("add_manual_lead", { p_business_id: businessId, p_whatsapp: novoFone, p_name: novoNome.trim() || null });
    if (error || !id) { setErro("Confira o WhatsApp, parece inválido."); return; }
    await adicionar(id as string);
    setNovoNome(""); setNovoFone("");
  }

  async function mudarStatus(id: string, status: string) {
    await createClient().from("clube_membros").update({ status }).eq("id", id);
    router.refresh();
  }

  async function remover(m: MembroLinha) {
    if (!window.confirm(`Tirar ${m.nome || formatFone(m.whatsapp)} do clube? O histórico de usos some junto.`)) return;
    await createClient().from("clube_membros").delete().eq("id", m.id);
    router.refresh();
  }

  function linkCartao(m: MembroLinha) {
    const url = `${appUrl}/${slug}/cartao/${m.token}`;
    const nome = m.nome?.trim().split(" ")[0];
    const txt = `${nome ? `Oi, ${nome}!` : "Oi!"} Você agora faz parte do ${cfg.nome} do ${nomeNegocio}. Seu cartão com os usos do mês e o QR para mostrar na mesa está aqui: ${url}`;
    return `https://wa.me/${m.whatsapp}?text=${encodeURIComponent(txt)}`;
  }

  return (
    <div className="mt-2 flex flex-col gap-3">
      <Chave ligado={cfg.ativo} onClick={() => { const n = !cfg.ativo; muda({ ativo: n }); salvar(n); }} rotulo="Clube ligado" dica="Os convidados que você escolher ganham o segundo prato principal." />
      {!cfg.ativo && (
        <p className="px-1 text-[13px] leading-relaxed text-text-secondary">Ligue para escolher os membros e definir as regras. Quem você convidar mostra o cartão no balcão e ganha o 2 por 1.</p>
      )}
      {cfg.ativo && (<>

      {cfg.ativo && painel.ativos + painel.usos > 0 && (
        <div className="grid grid-cols-3 gap-2 [&>*]:min-w-0">
          {[{ n: String(painel.ativos), t: "membros ativos" }, { n: String(painel.usos), t: "usos no mês" }, { n: reais(painel.custo), t: "custo no mês" }].map((x) => (
            <div key={x.t} className="rounded-[22px] bg-white p-3.5 ring-1 ring-black/[0.07]">
              <p className="font-[family-name:var(--font-manrope)] text-[20px] font-medium leading-none tabular-nums">{x.n}</p>
              <p className="mt-1.5 text-[12px] text-text-secondary">{x.t}</p>
            </div>
          ))}
        </div>
      )}
      {painel.atendentes.length > 0 && (
        <p className="px-1 text-[12.5px] leading-snug text-text-tertiary">Liberados por: {painel.atendentes.map(([n, q]) => `${n} (${q})`).join(", ")}.</p>
      )}

      <div className="flex flex-col gap-3 rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07]">
        <label className="text-[13px] font-medium">Nome do clube
          <input value={cfg.nome} onChange={(e) => muda({ nome: e.target.value })} maxLength={40} className={`${campo} mt-1`} />
        </label>
        <label className="text-[13px] font-medium">Usos por membro no mês
          <input type="number" min={1} max={31} value={cfg.usos_mes} onChange={(e) => muda({ usos_mes: Number(e.target.value) })} className={`${campo} mt-1`} />
        </label>
        <div>
          <p className="text-[13px] font-medium">Dias que vale</p>
          <div className="mt-1.5 flex gap-1.5">
            {DIAS.map((d, i) => {
              const on = cfg.dias.includes(i);
              return (
                <button key={i} type="button" aria-label={DIAS_NOME[i]} aria-pressed={on} onClick={() => muda({ dias: on ? cfg.dias.filter((x) => x !== i) : [...cfg.dias, i] })}
                  className={`h-11 min-w-0 flex-1 rounded-full text-[12px] font-medium ${on ? "bg-button-primary text-white" : "bg-surface-soft text-text-secondary"}`}>{d}</button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 [&>*]:min-w-0">
          <label className="text-[13px] font-medium">Das
            <input type="time" value={cfg.hora_inicio} onChange={(e) => muda({ hora_inicio: e.target.value })} className={`${campo} mt-1`} />
          </label>
          <label className="text-[13px] font-medium">Até
            <input type="time" value={cfg.hora_fim} onChange={(e) => muda({ hora_fim: e.target.value })} className={`${campo} mt-1`} />
          </label>
        </div>
        <p className="-mt-1 text-[12px] text-text-tertiary">Deixe vazio para valer o dia todo.</p>
        <div>
          <p className="text-[13px] font-medium">Datas bloqueadas</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {cfg.datas_bloqueadas.map((d) => (
              <button key={d} type="button" onClick={() => muda({ datas_bloqueadas: cfg.datas_bloqueadas.filter((x) => x !== d) })} className="min-h-[40px] rounded-full bg-surface-soft px-3.5 text-[13px]">
                {d.split("-").reverse().join("/")} ✕
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input type="date" value={novaData} onChange={(e) => setNovaData(e.target.value)} className={campo} />
            <button type="button" disabled={!novaData} onClick={() => { muda({ datas_bloqueadas: [...new Set([...cfg.datas_bloqueadas, novaData])].sort() }); setNovaData(""); }} className="min-h-[48px] shrink-0 rounded-full bg-surface-soft px-5 text-[14px] font-medium disabled:opacity-40">Bloquear</button>
          </div>
        </div>
        <label className="text-[13px] font-medium">Regras que o cliente vê
          <textarea value={cfg.regras} onChange={(e) => muda({ regras: e.target.value })} rows={3} maxLength={400} placeholder="Ex.: vale para o prato principal de menor valor. Bebidas e taxa de serviço são cobradas."
            className="mt-1 w-full resize-none rounded-2xl bg-surface-soft px-4 py-3 text-[15px] leading-snug outline-none focus:ring-2 focus:ring-black/15" />
        </label>
        {erro && <p role="alert" className="text-[13.5px] text-red-600">{erro}</p>}
        <button type="button" onClick={() => salvar()} disabled={salvando} className="min-h-[52px] rounded-full bg-button-primary text-[15px] font-medium text-white disabled:opacity-60">
          {salvando ? "Salvando…" : salvo ? "Salvo ✓" : "Salvar regras"}
        </button>
      </div>

      <p className="mt-2 text-[13px] font-medium uppercase tracking-wide text-text-tertiary">Membros ({membros.length})</p>
      <div className="flex flex-col gap-2 rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07]">
        <div className="flex gap-2">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); procurar(); } }} placeholder="Procurar cliente por nome ou telefone" className={campo} />
          <button type="button" onClick={procurar} className="min-h-[48px] shrink-0 rounded-full bg-surface-soft px-5 text-[14px] font-medium">Buscar</button>
        </div>
        <label className="text-[12.5px] text-text-secondary">Validade do convite
          <select value={prazo} onChange={(e) => setPrazo(e.target.value)} className="ml-2 rounded-full bg-surface-soft px-3 py-2 text-[13px] outline-none">
            <option value="0">Sem prazo</option><option value="30">30 dias</option><option value="90">90 dias</option><option value="365">1 ano</option>
          </select>
        </label>
        {(achados ?? []).map((a) => (
          <div key={a.id} className="flex items-center justify-between gap-2 rounded-2xl bg-surface-soft px-4 py-2.5">
            <span className="min-w-0 truncate text-[14px]">{a.name || formatFone(a.whatsapp)}</span>
            <button type="button" onClick={() => adicionar(a.id)} className="min-h-[40px] shrink-0 rounded-full bg-button-primary px-4 text-[13px] font-medium text-white">Adicionar</button>
          </div>
        ))}
        {achados && achados.length === 0 && <p className="text-[13px] text-text-secondary">Ninguém com esse nome. Cadastre abaixo.</p>}
        <details className="mt-1" open={achados !== null && achados.length === 0}>
          <summary className="cursor-pointer py-2 text-[13px] font-medium text-text-secondary">Convidar alguém que ainda não está na sua lista</summary>
          <div className="mt-1 flex flex-col gap-2">
            <input value={novoNome} onChange={(e) => setNovoNome(e.target.value)} placeholder="Nome" className={campo} />
            <input value={novoFone} onChange={(e) => setNovoFone(e.target.value)} inputMode="tel" placeholder="WhatsApp com DDD" className={campo} />
            <button type="button" onClick={adicionarNovo} disabled={novoFone.replace(/\D/g, "").length < 10} className="min-h-[48px] rounded-full bg-button-primary text-[14px] font-medium text-white disabled:opacity-40">Adicionar ao clube</button>
          </div>
        </details>
      </div>

      {membros.length === 0 ? (
        <p className="rounded-[22px] bg-surface-soft p-4 text-[14px] leading-relaxed text-text-secondary">Ainda não tem membros. Comece convidando seus melhores clientes.</p>
      ) : membros.map((m) => (
        <div key={m.id} className={`rounded-[22px] bg-white p-4 ring-1 ring-black/[0.07] ${m.status === "ativo" ? "" : "opacity-60"}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium">{m.nome || formatFone(m.whatsapp)}</p>
              <p className="text-[12.5px] text-text-secondary">
                {m.usos} {m.usos === 1 ? "uso" : "usos"} no mês{m.validoAte ? ` · até ${m.validoAte.split("-").reverse().join("/")}` : ""}{m.status !== "ativo" ? ` · ${m.status}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={linkCartao(m)} target="_blank" rel="noopener noreferrer" className="min-h-[40px] rounded-full bg-[#25D366] px-4 py-2.5 text-[13px] font-medium text-white">Mandar cartão</a>
            <button type="button" onClick={() => mudarStatus(m.id, m.status === "ativo" ? "pausado" : "ativo")} className="min-h-[40px] rounded-full bg-surface-soft px-4 text-[13px] font-medium">{m.status === "ativo" ? "Pausar" : "Reativar"}</button>
            <button type="button" onClick={() => remover(m)} className="min-h-[40px] px-2 text-[12.5px] text-text-tertiary underline">Remover</button>
          </div>
        </div>
      ))}
      </>)}
    </div>
  );
}
