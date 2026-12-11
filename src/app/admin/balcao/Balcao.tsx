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
        <button type="submit" className="min-h-[52px] shrink-0 rounded-full bg-button-primary px-6 text-[15px] font-medium text-white">Buscar</button>
      </form>
      <button type="button" onClick={() => setLendo(true)} className="min-h-[48px] self-start rounded-full bg-white px-5 text-[14px] font-medium ring-1 ring-black/[0.07]">
        Ler QR do cartão
      </button>

      {aviso && (
        <p ref={avisoRef} role="status" className={`rounded-[18px] px-4 py-3 text-[14px] leading-snug ${aviso.ok ? "bg-green-100 text-green-900" : "bg-[#FDECEC] text-[#B42318]"}`}>{aviso.texto}</p>
      )}

      {lista && lista.length === 0 && (
        <p className="rounded-[22px] bg-surface-soft p-4 text-[14px] leading-relaxed text-text-secondary">Ninguém encontrado. Confira o nome ou o telefone. Quem ainda não está na sua lista aparece depois do cadastro pelo QR da mesa.</p>
      )}

      {(lista ?? []).map((c) => {
        const clubeOk = clubeAtivo && c.membro_id && !c.motivo;
        return (
          <div key={c.lead_id} className="rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07]">
            <p className="text-[17px] font-medium leading-tight">{c.nome || "Sem nome"}</p>
            <p className="text-[13px] text-text-tertiary">{formatFone(c.whatsapp)} · {c.visitas} {c.visitas === 1 ? "visita" : "visitas"}</p>

            {pontosAtivo && (
              <div className="mt-4 border-t border-divider pt-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="font-[family-name:var(--font-manrope)] text-[30px] font-medium leading-none tabular-nums">{c.saldo}</p>
                    <p className="mt-1 text-[12.5px] text-text-secondary">pontos</p>
                  </div>
                  <button type="button" onClick={() => { setAviso(null); setAcao({ tipo: "pontos", cliente: c }); }} className="min-h-[48px] rounded-full bg-button-primary px-5 text-[14px] font-medium text-white">
                    Dar {porVisita} pontos da visita
                  </button>
                </div>
                {premios.length > 0 && (
                  <p className="mt-3 text-[12px] text-text-tertiary">Toque para trocar os pontos por um prêmio:</p>
                )}
                {premios.length > 0 && (
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {premios.map((p) => {
                      const pode = c.saldo >= p.pontos;
                      return (
                        <button key={p.id} type="button" disabled={!pode} onClick={() => { setAviso(null); setAcao({ tipo: "premio", cliente: c, premio: p }); }}
                          className="min-h-[56px] rounded-[18px] bg-surface-soft px-3 py-2 text-left disabled:opacity-45">
                          <span className="block text-[13.5px] font-medium leading-tight">{p.nome}</span>
                          <span className="block text-[12px] text-text-secondary">{p.pontos} pontos</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {clubeAtivo && c.membro_id && (
              <div className="mt-4 border-t border-divider pt-4">
                <p className="text-[13px] font-medium">{nomeClube}</p>
                <p className={`mt-1 text-[14px] leading-snug ${clubeOk ? "text-green-800" : "text-[#B42318]"}`}>{clubeOk ? "Pode usar agora." : c.motivo}</p>
                {formClube === c.lead_id ? (
                  <div className="mt-3 flex flex-col gap-2">
                    <input value={prato} onChange={(e) => setPrato(e.target.value)} placeholder="Prato grátis (opcional)" maxLength={80} className="min-h-[48px] rounded-2xl bg-surface-soft px-4 text-[15px] outline-none" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="Valor R$" className="min-h-[48px] rounded-2xl bg-surface-soft px-4 text-[15px] outline-none" />
                      <input value={mesa} onChange={(e) => setMesa(e.target.value)} placeholder="Mesa" maxLength={20} className="min-h-[48px] rounded-2xl bg-surface-soft px-4 text-[15px] outline-none" />
                    </div>
                    <p className="px-1 text-[12px] leading-snug text-text-tertiary">O valor do prato grátis mostra ao dono quanto o clube custa. Pode deixar em branco.</p>
                    <button type="button" onClick={() => setAcao({ tipo: "clube", cliente: c })} className="min-h-[48px] rounded-full bg-button-primary text-[14px] font-medium text-white">Liberar 2 por 1</button>
                  </div>
                ) : (
                  <button type="button" disabled={!clubeOk} onClick={() => { setAviso(null); setFormClube(c.lead_id); }} className="mt-3 min-h-[48px] rounded-full bg-button-primary px-5 text-[14px] font-medium text-white disabled:opacity-40">
                    Usar 2 por 1
                  </button>
                )}
              </div>
            )}
            <a href={cartaoWhats(c)} target="_blank" rel="noopener noreferrer" className="mt-4 block border-t border-divider pt-3 text-[13px] text-text-secondary underline">Mandar o cartão dele no WhatsApp</a>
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
