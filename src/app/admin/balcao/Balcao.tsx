"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatFone } from "@/lib/utils";
import { AtendenteModal } from "@/components/ui/AtendenteModal";
import { QRScanner } from "@/components/mobile/QRScanner";

type Cliente = {
  lead_id: string; nome: string | null; whatsapp: string; token: string; saldo: number; visitas: number;
  membro_id: string | null; membro_status: string | null; membro_validade: string | null; motivo: string | null;
};
type Premio = { id: string; nome: string; pontos: number };
type Acao =
  | { tipo: "pontos"; cliente: Cliente }
  | { tipo: "premio"; cliente: Cliente; premio: Premio }
  | { tipo: "clube"; cliente: Cliente };

const TOKEN = /[a-f0-9]{32}/i;
type Resposta = { ok?: boolean; motivo?: string; saldo?: number; pontos?: number; restantes?: number; premio?: string };

/**
 * Tela do balcão: o garçom acha o cliente, dá os pontos da visita, entrega um prêmio ou usa o
 * 2 por 1 do clube. Toda baixa pede o nome de quem está liberando.
 */
export function Balcao({ businessId, slug, nomeNegocio, appUrl, pontosAtivo, porVisita, clubeAtivo, nomeClube, premios, tokenInicial }: {
  businessId: string; slug: string; nomeNegocio: string; appUrl: string; pontosAtivo: boolean; porVisita: number; clubeAtivo: boolean; nomeClube: string; premios: Premio[]; tokenInicial: string;
}) {
  const [busca, setBusca] = useState(tokenInicial);
  const [lista, setLista] = useState<Cliente[] | null>(null);
  const [lendo, setLendo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [acao, setAcao] = useState<Acao | null>(null);
  const [formClube, setFormClube] = useState<string | null>(null);
  const [prato, setPrato] = useState("");
  const [valor, setValor] = useState("");
  const [mesa, setMesa] = useState("");
  const ultima = useRef("");
  const avisoRef = useRef<HTMLParagraphElement>(null);

  function mostrarAviso(a: { ok: boolean; texto: string } | null) {
    setAviso(a);
    if (a) setTimeout(() => avisoRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }

  function cartaoWhats(c: Cliente) {
    const nome = c.nome?.trim().split(" ")[0];
    const txt = `${nome ? `Oi, ${nome}!` : "Oi!"} Este é o seu cartão do ${nomeNegocio}. Aqui você vê seus pontos e benefícios, e mostra o QR ao garçom: ${appUrl}/${slug}/cartao/${c.token}`;
    return `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(txt)}`;
  }

  async function procurar(texto: string) {
    const t = texto.trim();
    ultima.current = t;
    if (t.length < 2) { setLista(null); return; }
    const { data } = await createClient().rpc("balcao_buscar", { p_business_id: businessId, p_busca: t });
    setLista((data ?? []) as Cliente[]);
  }

  useEffect(() => {
    // Só na abertura, quando o cliente chega pelo QR do cartão.
    if (!tokenInicial) return;
    ultima.current = tokenInicial;
    createClient().rpc("balcao_buscar", { p_business_id: businessId, p_busca: tokenInicial }).then(({ data }) => setLista((data ?? []) as Cliente[]));
  }, [businessId, tokenInicial]);

  function enviar(e: FormEvent) { e.preventDefault(); setAviso(null); procurar(busca); }

  function aoLerQR(texto: string) {
    setLendo(false);
    const achou = texto.match(TOKEN)?.[0] ?? texto;
    setBusca(achou);
    setAviso(null);
    procurar(achou);
  }

  async function confirmar(nome: string) {
    if (!acao) return;
    setOcupado(true);
    const supabase = createClient();
    let r: Resposta | null = null;
    if (acao.tipo === "pontos") {
      r = (await supabase.rpc("fidelidade_creditar", { p_business_id: businessId, p_lead_id: acao.cliente.lead_id, p_atendente: nome })).data as Resposta | null;
    } else if (acao.tipo === "premio") {
      r = (await supabase.rpc("fidelidade_resgatar", { p_business_id: businessId, p_lead_id: acao.cliente.lead_id, p_premio_id: acao.premio.id, p_atendente: nome })).data as Resposta | null;
    } else if (acao.cliente.membro_id) {
      r = (await supabase.rpc("clube_usar", {
        p_business_id: businessId, p_membro_id: acao.cliente.membro_id, p_atendente: nome,
        p_prato: prato.trim() || null, p_valor: Number(valor.replace(",", ".")) || 0, p_mesa: mesa.trim() || null,
      })).data as Resposta | null;
    }
    setOcupado(false);
    const nomeCli = acao.cliente.nome?.split(" ")[0] ?? "Cliente";
    if (r?.ok) {
      const texto = acao.tipo === "pontos" ? `${nomeCli} ganhou ${r.pontos} pontos. Saldo: ${r.saldo}.`
        : acao.tipo === "premio" ? `${r.premio} entregue para ${nomeCli}. Saldo: ${r.saldo}.`
        : `2 por 1 liberado para ${nomeCli}. Restam ${r.restantes} neste mês.`;
      mostrarAviso({ ok: true, texto });
      setFormClube(null); setPrato(""); setValor(""); setMesa("");
    } else {
      mostrarAviso({ ok: false, texto: r?.motivo ?? "Não consegui registrar agora. Tente de novo." });
    }
    setAcao(null);
    procurar(ultima.current);
  }

  return (
    <div className="mt-5 flex flex-col gap-3">
      <form onSubmit={enviar} className="flex gap-2">
        <input
          value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome ou telefone"
          className="min-h-[52px] min-w-0 flex-1 rounded-full bg-white px-5 text-[16px] outline-none ring-1 ring-black/[0.07] focus:ring-2 focus:ring-black/20"
        />
        <button type="submit" className="min-h-[52px] shrink-0 rounded-full bg-[#111318] px-6 text-[15px] font-medium text-white">Buscar</button>
      </form>
      <button type="button" onClick={() => setLendo(true)} className="min-h-[52px] rounded-full bg-[#111318] px-5 text-[15px] font-medium text-white">
        Ler QR do cartão
      </button>

      {aviso && (
        <p ref={avisoRef} role="status" className={`rounded-[20px] px-5 py-4 text-[15px] font-medium leading-snug text-white ${aviso.ok ? "border-l-[6px] border-[#22C55E]" : ""} ${aviso.ok ? "bg-[#111318]" : "bg-[#C8102E]"}`}>{aviso.texto}</p>
      )}

      {lista && lista.length === 0 && (
        <p className="rounded-[22px] bg-white p-4 text-[14px] leading-relaxed text-text-secondary ring-1 ring-black/[0.07]">Ninguém encontrado. Confira o nome ou o telefone. Quem ainda não está na sua lista aparece depois do cadastro pelo QR da mesa.</p>
      )}

      {(lista ?? []).map((c) => {
        const clubeOk = clubeAtivo && c.membro_id && !c.motivo;
        return (
          <div key={c.lead_id} className="overflow-hidden rounded-[28px] bg-white ring-1 ring-black/[0.07]">
            <div className="flex items-center gap-3 p-4 pb-2">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#111318] text-[18px] font-medium text-white">
                {(c.nome || "?").trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate font-[family-name:var(--font-manrope)] text-[19px] font-medium leading-tight">{c.nome || "Sem nome"}</p>
                <p className="text-[13px] text-text-secondary">{formatFone(c.whatsapp)} · {c.visitas} {c.visitas === 1 ? "visita" : "visitas"}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3 p-3">
              {pontosAtivo && (
                <div className="rounded-[22px] bg-surface-soft p-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="font-[family-name:var(--font-manrope)] text-[36px] font-medium leading-none tabular-nums">{c.saldo}</p>
                      <p className="mt-1 text-[12.5px] font-medium text-[#0B8A5F]">pontos</p>
                    </div>
                    <button type="button" onClick={() => { setAviso(null); setAcao({ tipo: "pontos", cliente: c }); }} className="min-h-[48px] rounded-full bg-[#111318] px-5 text-[14px] font-medium text-white">
                      Dar {porVisita} pontos da visita
                    </button>
                  </div>
                  {premios.length > 0 && (
                    <>
                      <p className="mt-4 text-[12.5px] text-text-secondary">Toque para trocar os pontos por um prêmio:</p>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        {premios.map((p) => {
                          const pode = c.saldo >= p.pontos;
                          return (
                            <button key={p.id} type="button" disabled={!pode} onClick={() => { setAviso(null); setAcao({ tipo: "premio", cliente: c, premio: p }); }}
                              className={`min-h-[58px] rounded-[18px] px-3 py-2 text-left ${pode ? "bg-white text-[#111318] ring-1 ring-[#22C55E]" : "bg-white text-[#111318] opacity-45 ring-1 ring-black/[0.07]"}`}>
                              <span className="block text-[13.5px] font-medium leading-tight">{p.nome}</span>
                              <span className={`block text-[12px] ${pode ? "text-[#0B8A5F]" : "text-text-secondary"}`}>{p.pontos} pontos</span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {clubeAtivo && c.membro_id && (
                <div className="rounded-[22px] bg-surface-soft p-4">
                  <p className="flex items-center gap-2 font-[family-name:var(--font-manrope)] text-[17px] font-medium"><span className="h-2 w-2 rounded-full bg-[#C8102E]" />{nomeClube}</p>
                  {clubeOk ? (
                    <p className="mt-1 flex items-center gap-2 text-[14px] font-medium text-[#0B8A5F]"><span className="h-2 w-2 rounded-full bg-[#22C55E]" />Pode usar agora.</p>
                  ) : (
                    <p className="mt-2 rounded-2xl bg-white px-3.5 py-2.5 text-[13.5px] font-medium leading-snug text-[#C8102E] ring-1 ring-black/[0.07]">{c.motivo}</p>
                  )}
                  {formClube === c.lead_id ? (
                    <div className="mt-3 flex flex-col gap-2">
                      <input value={prato} onChange={(e) => setPrato(e.target.value)} placeholder="Prato grátis (opcional)" maxLength={80} className="min-h-[48px] rounded-2xl bg-white px-4 text-[15px] text-[#111318] outline-none ring-1 ring-black/[0.07]" />
                      <div className="grid grid-cols-2 gap-2">
                        <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="Valor R$" className="min-h-[48px] min-w-0 rounded-2xl bg-white px-4 text-[15px] text-[#111318] outline-none ring-1 ring-black/[0.07]" />
                        <input value={mesa} onChange={(e) => setMesa(e.target.value)} placeholder="Mesa" maxLength={20} className="min-h-[48px] min-w-0 rounded-2xl bg-white px-4 text-[15px] text-[#111318] outline-none ring-1 ring-black/[0.07]" />
                      </div>
                      <p className="px-1 text-[12px] leading-snug text-text-secondary">O valor do prato grátis mostra ao dono quanto o clube custa. Pode deixar em branco.</p>
                      <button type="button" onClick={() => setAcao({ tipo: "clube", cliente: c })} className="min-h-[50px] rounded-full bg-[#111318] text-[15px] font-medium text-white">Liberar 2 por 1</button>
                    </div>
                  ) : (
                    <button type="button" disabled={!clubeOk} onClick={() => { setAviso(null); setFormClube(c.lead_id); }} className="mt-3 min-h-[48px] rounded-full bg-[#111318] px-5 text-[14px] font-medium text-white disabled:opacity-35">
                      Usar 2 por 1
                    </button>
                  )}
                </div>
              )}

              <a href={cartaoWhats(c)} target="_blank" rel="noopener noreferrer" className="flex min-h-[46px] items-center justify-center rounded-full bg-white text-[14px] font-medium text-[#0B8A5F] ring-1 ring-[#0B8A5F]/40">Mandar o cartão dele no WhatsApp</a>
            </div>
          </div>
        );
      })}

      {lendo && <QRScanner onDetect={aoLerQR} onClose={() => setLendo(false)} />}
      {acao && (
        <AtendenteModal
          titulo="Quem está liberando?"
          descricao="Seu nome fica gravado junto com esta baixa. O dono vê quem liberou cada uma."
          confirmar={acao.tipo === "pontos" ? "Dar pontos" : acao.tipo === "premio" ? "Entregar prêmio" : "Liberar 2 por 1"}
          ocupado={ocupado}
          onCancelar={() => setAcao(null)}
          onConfirmar={confirmar}
        />
      )}
    </div>
  );
}
