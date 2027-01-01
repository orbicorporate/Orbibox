"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { abrirItem, acoesDe, BotaoAcao } from "./acoes";
import { abrir, contar, contatoSalvo, Folha, guardarContato, Ic, Img, ir, mascaraTel, sessaoAtual, telOk, zap, type Dados, type Item } from "./base";
import s from "./vitrine.module.css";

export type Fala = { role: string; content: string; erro?: boolean };
export type Conversa = { falas: Fala[]; pensando: boolean; pedirContato: boolean; iniciar: () => void; perguntar: (t: string) => void; capturar: (nome: string, tel: string) => Promise<string | null>; dispensar: () => void };
const ler = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const gravar = (k: string, v: string) => { try { window.localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };

/** A conversa com a IA da marca: fica salva, retoma de onde parou e liga o contato ao negócio. */
export function useConversa(d: Dados): Conversa {
  const [falas, setFalas] = useState<Fala[]>([]);
  const [pensando, setPensando] = useState(false);
  const [temContato, setTemContato] = useState(true);
  const [dispensou, setDispensou] = useState(false);
  const atuais = useRef<Fala[]>([]);
  const ocupada = useRef(false);
  const conversa = useRef<Promise<string | null> | null>(null);
  const por = useCallback((f: Fala[]) => { atuais.current = f; setFalas(f); }, []);

  const iniciar = useCallback(() => {
    if (conversa.current) return conversa.current;
    setTemContato(!!ler(`orbi_lead_${d.id}`));
    setDispensou(Date.now() - Number(ler(`orbi_lead_nao_${d.id}`) ?? 0) < 86400000);
    conversa.current = (async () => {
      const sb = createClient();
      const guardada = ler(`orbi_conv_${d.id}`);
      let id: string | null = null;
      if (guardada) {
        const { data } = await sb.from("conversations").select("id").eq("id", guardada).maybeSingle();
        if (data) {
          id = data.id;
          const { data: msgs } = await sb.from("messages").select("role, content").eq("conversation_id", data.id).order("created_at", { ascending: true });
          // O que a pessoa digitou enquanto o histórico carregava continua no fim.
          if (msgs?.length) por([...msgs.map((m) => ({ role: m.role, content: m.content })), ...atuais.current]);
        }
      }
      if (!id) {
        const { data } = await sb.from("conversations").insert({ business_id: d.id, visitor_session_id: sessaoAtual(), channel: "web" }).select("id").single();
        if (data) { id = data.id; gravar(`orbi_conv_${d.id}`, data.id); }
      }
      // Quem já deixou o número neste aparelho entra na conversa com nome, sem digitar de novo.
      const c = contatoSalvo(d.id);
      if (id && telOk(c.tel) && !ler(`orbi_conv_lead_${id}`)) {
        const conv = id;
        void fetch("/api/leads/capturar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId: d.id, conversationId: conv, sessionId: sessaoAtual(), origem: "chat", nome: c.nome, whatsapp: c.tel }) }).then((r) => { if (r.ok) gravar(`orbi_conv_lead_${conv}`, "1"); }).catch(() => {});
      }
      return id;
    })().catch(() => null);
    return conversa.current;
  }, [d.id, por]);

  const perguntar = useCallback(async (texto: string) => {
    if (ocupada.current) return;
    ocupada.current = true;
    setPensando(true);
    contar("zara");
    const minha: Fala = { role: "visitor", content: texto };
    por([...atuais.current, minha]);
    try {
      const id = await iniciar();
      const sb = createClient();
      const antes = atuais.current.filter((f) => f !== minha && !f.erro).slice(-20).map(({ role, content }) => ({ role, content }));
      if (id) await sb.from("messages").insert({ conversation_id: id, role: "visitor", content: texto });
      const r = await fetch("/api/orbi-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId: d.id, conversationId: id, message: texto, history: antes, temContato: !!ler(`orbi_lead_${d.id}`) }) });
      const j = (await r.json()) as { reply?: string; leadCapturado?: boolean };
      if (!r.ok || !j.reply) throw new Error("sem resposta");
      if (j.leadCapturado) { setTemContato(true); gravar(`orbi_lead_${d.id}`, "1"); }
      por([...atuais.current, { role: "agent", content: j.reply }]);
    } catch {
      por([...atuais.current, { role: "agent", content: d.whatsapp ? "Não consegui responder agora. Tente de novo ou fale com a equipe." : "Não consegui responder agora. Tente de novo em instantes.", erro: true }]);
    } finally { ocupada.current = false; setPensando(false); }
  }, [d.id, d.whatsapp, iniciar, por]);

  const capturar = useCallback(async (nome: string, tel: string) => {
    try {
      const id = await iniciar();
      const r = await fetch("/api/leads/capturar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId: d.id, conversationId: id, sessionId: sessaoAtual(), origem: "chat", nome: nome.trim(), whatsapp: tel, confirmar: true }) });
      const j = (await r.json()) as { error?: string; mensagem?: string };
      if (!r.ok) return j.error ?? "Não consegui salvar agora. Tente de novo.";
      guardarContato(d.id, nome, tel);
      gravar(`orbi_lead_${d.id}`, "1");
      if (id) gravar(`orbi_conv_lead_${id}`, "1");
      setTemContato(true);
      por([...atuais.current, { role: "agent", content: j.mensagem ?? "Anotado!" }]);
      return null;
    } catch { return "Não consegui salvar agora. Tente de novo."; }
  }, [d.id, iniciar, por]);

  const ultima = falas.at(-1);
  const pedirContato = !temContato && !dispensou && !pensando && ultima?.role === "agent" && !ultima.erro && (/\[\[contato\]\]/i.test(ultima.content) || falas.filter((f) => f.role === "visitor").length >= 2);
  return { falas, pensando, pedirContato, iniciar, perguntar, capturar, dispensar: () => { setDispensou(true); gravar(`orbi_lead_nao_${d.id}`, String(Date.now())); } };
}

function Texto({ t }: { t: string }) {
  const limpo = t.replace(/\[\[[^\]]*\]\]/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return <>{limpo.split("\n").map((l, i) => {
    const item = /^[-*•]\s+/.test(l.trim());
    return <span key={i} style={{ display: "block", minHeight: l.trim() ? undefined : 8, paddingLeft: item ? 14 : 0, textIndent: item ? -14 : 0 }}>{item ? "• " : ""}{l.replace(/^\s*[-*•]\s+/, "").split(/(\*\*[^*]+\*\*)/g).map((p, j) => p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={j}>{p.slice(2, -2)}</b> : p)}</span>;
  })}</>;
}
function CartaoContato({ d, c }: { d: Dados; c: Conversa }) {
  const [nome, setNome] = useState(() => contatoSalvo(d.id).nome);
  const [tel, setTel] = useState(() => contatoSalvo(d.id).tel);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!telOk(tel)) return setErro("Digite o WhatsApp com DDD.");
    setIndo(true); setErro(null);
    const r = await c.capturar(nome, tel);
    setIndo(false);
    if (r) setErro(r);
  }
  return (
    <form onSubmit={enviar} className={s.card} style={{ display: "flex", flexDirection: "column", gap: 10, background: "#fff" }}>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Quer que a equipe te chame?</p>
      <label className={`${s.campo} ${s.campoCinza}`}><span>Seu nome (opcional)</span><input value={nome} onChange={(e) => setNome(e.target.value.slice(0, 80))} autoComplete="given-name" /></label>
      <label className={`${s.campo} ${s.campoCinza}`}><span>WhatsApp</span><input value={tel} onChange={(e) => setTel(mascaraTel(e.target.value))} inputMode="tel" autoComplete="tel-national" placeholder="(11) 90000-0000" /></label>
      {erro && <p className={s.erro} role="alert">{erro}</p>}
      <div style={{ display: "flex", gap: 8 }}><button type="submit" disabled={indo} className={s.botaoEscuro} style={{ flex: 1 }}>{indo ? "Salvando..." : "Pode me chamar"}</button><button type="button" className={`${s.pilula} ${s.pilulaCinza}`} onClick={c.dispensar}>Agora não</button></div>
    </form>
  );
}

/** `inicio`: pergunta que já vem escrita no campo (link de um item, por exemplo). */
export function FolhaOrbi({ d, c, inicio }: { d: Dados; c: Conversa; inicio: string }) {
  const { falas, pensando, iniciar } = c;
  const [texto, setTexto] = useState(inicio);
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => { iniciar(); }, [iniciar]);
  useEffect(() => { if (falas.length) fim.current?.scrollIntoView({ block: "end" }); }, [falas.length, pensando, c.pedirContato]);
  const enviar = (t: string) => { if (!t.trim() || pensando) return; setTexto(""); c.perguntar(t.trim()); };
  const sugestoes = d.perguntas.length ? d.perguntas : d.catalogo.flatMap((g) => d.itens.find((i) => i.id === g.ids[0])?.titulo ?? []).slice(0, 4);
  const falar = acoesDe(d).find((a) => a.id === "whatsapp");
  return (
    <Folha rotulo={`Conversa com ${d.agente}`} cheia>
      <div className={s.conversa} aria-live="polite">
        {falas.length === 0 && !pensando && (
          <div style={{ margin: "auto 0", display: "flex", flexDirection: "column", gap: 20 }}>
            <p className={s.h1}>Pergunte <b>o que quiser</b></p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{(sugestoes.length ? sugestoes : ["Quero saber mais sobre vocês", "Como funciona?"]).map((q) => <button key={q} type="button" className={`${s.pilula} ${s.pilulaQuebra}`} onClick={() => enviar(q)}>{q}</button>)}</div>
          </div>
        )}
        {falas.map((f, i) => {
          const ia = f.role !== "visitor";
          const itens = ia ? [...f.content.matchAll(/\[\[produto:([^\]]+)\]\]/g)].map((m) => d.itens.find((x) => x.id === m[1].trim())).filter((x): x is Item => !!x) : [];
          return (
            <div key={i} className={ia ? s.falaOrbi : s.falaMinha}>
              <div><Texto t={f.content} /></div>
              {itens.map((x) => <button key={x.id} type="button" className={`${s.pilula} ${x.fotos[0] ? s.pilulaFoto : ""}`} style={{ maxWidth: "100%" }} onClick={() => abrirItem(x)}>{x.fotos[0] && <span className={s.bolinha}><Img src={x.fotos[0]} alt="" sizes="40px" /></span>}<span className={s.ordemNome}>{x.titulo}</span><Ic n="avancar" t={16} /></button>)}
              {ia && /\[\[endereco\]\]/i.test(f.content) && d.enderecos.length > 0 && <button type="button" className={s.pilula} onClick={() => abrir("rota")}><Ic n="mapa" t={20} />Como chegar</button>}
              {ia && (f.erro || /\[\[contato\]\]/i.test(f.content)) && falar && <BotaoAcao a={falar} className={s.pilula}><Ic n="whats" t={20} />Falar no WhatsApp</BotaoAcao>}
              {ia && d.reserva && /reserv/i.test(f.content) && <button type="button" className={s.pilula} onClick={() => ir("reservar")}><Ic n="reserva" t={20} />Reservar mesa</button>}
            </div>
          );
        })}
        {pensando && <div className={s.falaOrbi}><div className={s.pontos} role="status" aria-label="Escrevendo a resposta"><i /><i /><i /></div></div>}
        {c.pedirContato && <CartaoContato d={d} c={c} />}
        <div ref={fim} style={{ scrollMarginBottom: 100 }} />
      </div>
      <form className={s.rodape} onSubmit={(e) => { e.preventDefault(); enviar(texto); }}>
        <div className={s.busca} style={{ flex: 1 }}><input aria-label="Sua pergunta" placeholder="Escreva aqui..." value={texto} maxLength={500} onChange={(e) => setTexto(e.target.value)} enterKeyHint="send" autoComplete="off" /><button type="submit" className={`${s.redondo} ${s.preto}`} disabled={!texto.trim() || pensando} aria-label="Enviar"><Ic n="enviar" /></button></div>
      </form>
    </Folha>
  );
}
export const linkZapItem = (d: Dados, titulo: string) => zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}. Quero saber mais sobre ${titulo}.`);
