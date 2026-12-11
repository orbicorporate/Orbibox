"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

type Config = Database["public"]["Tables"]["fidelidade_config"]["Row"];
type Premio = Database["public"]["Tables"]["fidelidade_premios"]["Row"];
export type MovLinha = { nome: string; pontos: number; tipo: string; premio: string | null; atendente: string; em: string };
const campo = "min-h-[48px] w-full min-w-0 rounded-2xl bg-surface-soft px-4 text-[15px] outline-none focus:ring-2 focus:ring-black/15";

/** Pontos por visita e prêmios. O saldo mora no cartão do cliente e a baixa é feita no Balcão. */
export function FidelidadeAdmin({ businessId, config, premios, extrato }: { businessId: string; slug: string; config: Config | null; premios: Premio[]; extrato: MovLinha[] }) {
  const router = useRouter();
  const [ativo, setAtivo] = useState(config?.ativo ?? false);
  const [porVisita, setPorVisita] = useState(String(config?.pontos_por_visita ?? 10));
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [nome, setNome] = useState("");
  const [pontos, setPontos] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function salvar(novoAtivo = ativo) {
    setSalvando(true); setErro(null);
    const { error } = await createClient().from("fidelidade_config").upsert({
      business_id: businessId, ativo: novoAtivo, pontos_por_visita: Math.min(1000, Math.max(1, Number(porVisita) || 10)), updated_at: new Date().toISOString(),
    });
    setSalvando(false);
    if (error) setErro("Não consegui salvar agora. Tente de novo."); else { setSalvo(true); router.refresh(); }
  }

  async function addPremio() {
    const p = Number(pontos);
    if (nome.trim().length < 2 || !p || p < 1) return;
    const { error } = await createClient().from("fidelidade_premios").insert({ business_id: businessId, nome: nome.trim().slice(0, 60), pontos: Math.round(p) });
    if (error) { setErro("Não consegui adicionar o prêmio."); return; }
    setNome(""); setPontos(""); router.refresh();
  }

  async function alternar(p: Premio) {
    await createClient().from("fidelidade_premios").update({ ativo: !p.ativo }).eq("id", p.id);
    router.refresh();
  }

  async function remover(p: Premio) {
    if (!window.confirm(`Apagar o prêmio ${p.nome}?`)) return;
    await createClient().from("fidelidade_premios").delete().eq("id", p.id);
    router.refresh();
  }

  return (
    <div className="mt-2 flex flex-col gap-3">
      <button type="button" role="switch" aria-checked={ativo} onClick={() => { const n = !ativo; setAtivo(n); salvar(n); }} className="flex w-full items-center justify-between gap-3 rounded-[22px] bg-white p-4 text-left ring-1 ring-black/[0.07]">
        <span>
          <span className="block text-[15px] font-medium">Pontos ligados</span>
          <span className="block text-[12.5px] text-text-secondary">O cliente soma pontos a cada visita e troca por prêmios.</span>
        </span>
        <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${ativo ? "bg-on-background" : "bg-surface-soft ring-1 ring-black/10"}`}>
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${ativo ? "left-[22px]" : "left-0.5"}`} />
        </span>
      </button>

      {!ativo && (
        <p className="px-1 text-[13px] leading-relaxed text-text-secondary">Ligue para o cliente ganhar pontos a cada visita e trocar por prêmios que você escolher.</p>
      )}
      {ativo && (<>
      <div className="flex flex-col gap-3 rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07]">
        <label className="text-[13px] font-medium">Pontos por visita
          <input type="number" min={1} max={1000} value={porVisita} onChange={(e) => { setPorVisita(e.target.value); setSalvo(false); }} className={`${campo} mt-1`} />
        </label>
        <p className="-mt-1 text-[12px] text-text-tertiary">Uma visita por cliente a cada 6 horas.</p>
        <button type="button" onClick={() => salvar()} disabled={salvando} className="min-h-[52px] rounded-full bg-button-primary text-[15px] font-medium text-white disabled:opacity-60">
          {salvando ? "Salvando…" : salvo ? "Salvo ✓" : "Salvar pontos"}
        </button>
        {erro && <p role="alert" className="text-[13.5px] text-red-600">{erro}</p>}
      </div>

      <p className="mt-2 text-[13px] font-medium uppercase tracking-wide text-text-tertiary">Prêmios</p>
      {premios.length === 0 && <p className="px-1 text-[13px] leading-relaxed text-text-secondary">Cadastre ao menos um prêmio, por exemplo uma sobremesa por 30 pontos. É ele que faz o cliente voltar.</p>}
      <div className="flex flex-col gap-2 rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07]">
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Sobremesa da casa" maxLength={60} className={campo} />
        <div className="flex gap-2">
          <input value={pontos} onChange={(e) => setPontos(e.target.value)} inputMode="numeric" placeholder="Pontos" className={campo} />
          <button type="button" onClick={addPremio} disabled={nome.trim().length < 2 || !Number(pontos)} className="min-h-[48px] shrink-0 rounded-full bg-button-primary px-6 text-[14px] font-medium text-white disabled:opacity-40">Adicionar</button>
        </div>
      </div>
      {premios.map((p) => (
        <div key={p.id} className={`flex items-center justify-between gap-2 rounded-[20px] bg-white px-4 py-3 ring-1 ring-black/[0.07] ${p.ativo ? "" : "opacity-55"}`}>
          <span className="min-w-0">
            <span className="block truncate text-[14.5px] font-medium">{p.nome}</span>
            <span className="block text-[12.5px] text-text-secondary">{p.pontos} pontos</span>
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => alternar(p)} className="min-h-[40px] rounded-full bg-surface-soft px-3.5 text-[13px] font-medium">{p.ativo ? "Pausar" : "Ativar"}</button>
            <button type="button" onClick={() => remover(p)} className="min-h-[40px] px-2 text-[12.5px] text-text-tertiary underline">Apagar</button>
          </span>
        </div>
      ))}

      {extrato.length > 0 && (
        <>
          <p className="mt-2 text-[13px] font-medium uppercase tracking-wide text-text-tertiary">Últimos movimentos</p>
          <ul className="flex flex-col gap-2">
            {extrato.map((m, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-[18px] bg-white px-4 py-3 ring-1 ring-black/[0.07]">
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium">{m.nome}</span>
                  <span className="block truncate text-[12.5px] text-text-secondary">
                    {m.tipo === "resgate" ? `Trocou por ${m.premio}` : m.tipo === "visita" ? "Visita" : "Ajuste"} · liberado por {m.atendente} · {new Date(m.em).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                  </span>
                </span>
                <span className={`shrink-0 text-[14px] font-medium tabular-nums ${m.pontos < 0 ? "text-[#B42318]" : "text-green-800"}`}>{m.pontos > 0 ? "+" : ""}{m.pontos}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      </>)}
    </div>
  );
}
