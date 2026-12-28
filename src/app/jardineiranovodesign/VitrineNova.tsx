"use client";

import Image from "next/image";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { abrir, assinar, Brilho, CardFoto, Ic, ir, reais, semAcento, type Dados, type Item, type NomeIcone } from "./base";
import { Cardapio, Presente, Reservar } from "./fluxos";
import { acoesDe, Bolinhas, BotaoAcao, Casa, Flutuante, FolhaAvaliar, FolhaBolinhas, FolhaBotao, FolhaCadastro, FolhaCartao, FolhaDelivery, FolhaItem, FolhaMateriais, FolhaOrbi, FolhaRota, FolhaVoucher, Rodape, Vantagens, type Acao, type Fala } from "./recursos";
import s from "./vitrine.module.css";

const ABAS: { id: string; nome: string; icone: NomeIcone }[] = [
  { id: "", nome: "Início", icone: "inicio" },
  { id: "cardapio", nome: "Cardápio", icone: "cardapio" },
  { id: "vantagens", nome: "Vantagens", icone: "oferta" },
  { id: "casa", nome: "A casa", icone: "casa" },
];

export function VitrineNova({ d }: { d: Dados }) {
  const hash = useSyncExternalStore(assinar, () => window.location.hash.slice(1), () => "");
  const [pedida, tipo, bruto = ""] = hash.split("/");
  let id = bruto;
  try { id = decodeURIComponent(bruto); } catch { /* endereço quebrado: usa como veio */ }
  // Endereço de tela que não existe (ou de recurso desligado) cai no início.
  const existe: Record<string, boolean> = { cardapio: d.secoes.length > 0, vantagens: true, casa: true, reservar: !!d.reserva, presente: !!d.gift };
  const tela = existe[pedida] ? pedida : "";
  const abas = ABAS.filter((a) => a.id === "" || existe[a.id]);

  const [motivo, setMotivo] = useState<string | null>(null);
  const reservar = (m: string | null) => { setMotivo(m); ir("reservar"); };

  // A conversa fica aqui em cima: abrir um item no meio do papo e voltar não apaga nada.
  const [falas, setFalas] = useState<Fala[]>([]);
  const [pensando, setPensando] = useState(false);
  const ocupada = useRef(false);
  async function perguntar(texto: string) {
    if (ocupada.current) return;
    ocupada.current = true;
    const antes = falas.filter((f) => !f.erro).slice(-20).map(({ role, content }) => ({ role, content }));
    setFalas((f) => [...f, { role: "visitor", content: texto }]);
    setPensando(true);
    try {
      const r = await fetch("/api/orbi-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId: d.id, message: texto, history: antes, temContato: true }) });
      const j = (await r.json()) as { reply?: string };
      if (!r.ok || !j.reply) throw new Error("sem resposta");
      const resposta = j.reply;
      setFalas((f) => [...f, { role: "agent", content: resposta }]);
    } catch {
      setFalas((f) => [...f, { role: "agent", content: "Não consegui responder agora. Tente de novo ou fale com a equipe.", erro: true }]);
    } finally { ocupada.current = false; setPensando(false); }
  }

  const pratos = d.secoes.flatMap((x) => x.pratos);
  const prato = tipo === "prato" ? pratos.find((p) => p.id === id) : undefined;
  const [idPai, idOpcao] = tipo === "opcao" ? id.split("~") : [];
  const pai = idPai ? d.itens.find((i) => i.id === idPai) : undefined;
  const opcao = pai?.lista?.itens.find((x) => x.id === idOpcao);
  const item: Item | undefined = opcao ? { ...opcao, titulo: opcao.nome } : tipo === "item" ? d.itens.find((i) => i.id === id)
    : prato ? { id: prato.id, titulo: prato.nome, descricao: prato.descricao, preco: prato.preco, fotos: prato.foto ? [prato.foto] : [] } : undefined;
  const voucher = tipo === "voucher" ? d.vouchers.find((v) => v.id === id) : undefined;
  const fluxo = tela === "reservar" || tela === "presente";

  return (
    <div className={s.palco}>
      <main className={s.coluna}>
        {tela === "cardapio" ? <Cardapio d={d} />
          : tela === "vantagens" ? <Vantagens d={d} />
          : tela === "casa" ? <Casa d={d} />
          : tela === "presente" && d.gift ? <Presente d={d} gift={d.gift} />
          : tela === "reservar" && d.reserva ? <Reservar d={d} cfg={d.reserva} motivo={motivo} tirarMotivo={() => setMotivo(null)} />
          : <Inicio d={d} perguntar={(t) => { abrir("orbi"); if (t) void perguntar(t); }} />}
      </main>
      <div className={s.doca}>
        <nav className={s.nav} aria-label="Menu" style={{ gridTemplateColumns: `repeat(${abas.length}, 1fr)` }}>
          {abas.map((a) => <button key={a.id} type="button" onClick={() => ir(a.id)} aria-current={tela === a.id ? "page" : undefined} className={`${s.aba} ${tela === a.id ? s.abaOn : ""}`}><Ic n={a.icone} />{a.nome}</button>)}
        </nav>
        {/* Reservar e Presente têm o próprio botão principal, então o flutuante sai da frente. */}
        {!fluxo && <Flutuante d={d} />}
      </div>
      {item && <FolhaItem key={item.id} d={d} item={item} prato={!!prato || !!opcao} pai={opcao ? pai : undefined} reservar={reservar} />}
      {voucher && <FolhaVoucher key={voucher.id} d={d} v={voucher} reservar={reservar} />}
      {tipo === "orbi" && <FolhaOrbi d={d} falas={falas} pensando={pensando} perguntar={perguntar} />}
      {tipo === "rota" && d.endereco && <FolhaRota endereco={d.endereco} />}
      {tipo === "avaliar" && <FolhaAvaliar d={d} />}
      {tipo === "cadastro" && <FolhaCadastro d={d} />}
      {tipo === "cartao" && d.clube && <FolhaCartao clube={d.clube} />}
      {tipo === "delivery" && d.delivery.length > 0 && <FolhaDelivery d={d} />}
      {tipo === "materiais" && d.materiais.length > 0 && <FolhaMateriais d={d} />}
      {tipo === "bolinhas" && <FolhaBolinhas d={d} />}
      {tipo === "botao" && <FolhaBotao d={d} />}
    </div>
  );
}

function Inicio({ d, perguntar }: { d: Dados; perguntar: (t: string) => void }) {
  const [busca, setBusca] = useState("");
  const [copiado, setCopiado] = useState(false);
  const achar = (re: RegExp) => d.itens.find((i) => re.test(semAcento(i.titulo)));
  const principal = achar(/rodizio/) ?? d.itens[0];
  const pilulas = [achar(/rodizio/), achar(/buffet/), achar(/drink/), achar(/sobremesa/), achar(/adega/)].filter((i): i is Item => !!i);
  const ocasioes = [achar(/natal/), achar(/ano novo/), achar(/pacote/), achar(/evento/)].filter((i): i is Item => !!i);
  const acoes = useMemo(() => acoesDe(d), [d]);

  const q = semAcento(busca.trim());
  const resultados = useMemo(() => {
    if (q.length < 2) return [];
    type R = { chave: string; nome: string; sub: string | null; foto: string | null; acao: Acao };
    const r: R[] = acoes.filter((a) => a.id !== "orbi" && a.busca.split(" ").some((p) => p.startsWith(q.split(" ")[0]))).slice(0, 2).map((a) => ({ chave: a.id, nome: a.nome, sub: null, foto: null, acao: a }));
    const nova = (id: string, nome: string, t: string): Acao => ({ id, nome, icone: "cardapio", busca: "", fazer: () => abrir(t, id) });
    for (const i of d.itens) if (semAcento(`${i.titulo} ${i.descricao ?? ""}`).includes(q)) r.push({ chave: i.id, nome: i.titulo, sub: null, foto: i.fotos[0] ?? null, acao: nova(i.id, i.titulo, "item") });
    for (const x of d.secoes) for (const p of x.pratos) if (semAcento(`${p.nome} ${p.descricao ?? ""} ${x.nome}`).includes(q)) r.push({ chave: p.id, nome: p.nome, sub: x.nome, foto: p.foto, acao: nova(p.id, p.nome, "prato") });
    // Opções de dentro dos itens (leitão, chopp...), sem repetir o que o cardápio já achou.
    for (const i of d.itens) for (const x of i.lista?.itens ?? []) if (semAcento(`${x.nome} ${x.descricao ?? ""}`).includes(q) && !r.some((y) => semAcento(y.nome) === semAcento(x.nome))) r.push({ chave: `${i.id}~${x.id}`, nome: x.nome, sub: i.titulo, foto: x.fotos[0] ?? null, acao: nova(`${i.id}~${x.id}`, x.nome, "opcao") });
    return r.slice(0, 6);
  }, [q, d, acoes]);

  async function compartilhar() {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) await navigator.share({ title: d.nome, url });
      else { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 1800); }
    } catch { /* a pessoa fechou o compartilhar */ }
  }

  return (
    <div className={s.tela}>
      <header style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {d.logo && <span className={s.bolinha} style={{ width: 48, height: 48, background: "#fff" }}><Image src={d.logo} alt="" fill sizes="48px" priority /></span>}
        <button type="button" style={{ flex: 1, lineHeight: 1.3, minWidth: 0, minHeight: 48 }} onClick={() => ir("casa")}>
          <span style={{ display: "block", fontSize: 17, fontWeight: 700 }}>{d.nome}</span>
          <span style={{ fontSize: 13, color: "var(--suave)", display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: d.aberto ? "#17864a" : "#9a9a9a" }} />{copiado ? "Link copiado" : d.horario}</span>
        </button>
        <button type="button" className={s.redondo} aria-label="Compartilhar" onClick={compartilhar}><Ic n="compartilhar" /></button>
      </header>

      <h1 className={s.h1}>O que vamos <b>celebrar</b> hoje?</h1>

      <form className={s.busca} role="search" onSubmit={(e) => { e.preventDefault(); const t = busca.trim(); setBusca(""); perguntar(t); }}>
        <span style={{ color: "var(--suave)", display: "flex" }}><Ic n="lupa" t={20} /></span>
        <input aria-label="Buscar ou perguntar" placeholder="Picanha, reserva..." value={busca} maxLength={200} onChange={(e) => setBusca(e.target.value)} enterKeyHint="search" autoComplete="off" />
        <button type="submit" className={s.botaoEscuro}><Brilho />Orbi IA</button>
      </form>

      {q.length >= 2 && (
        <div className={s.resultados}>
          {resultados.map((r) => (
            <BotaoAcao key={r.chave} a={r.acao} className={s.resultado}>
              <span className={s.bolinha} style={{ width: 44, height: 44, background: "#efefef", display: "flex", alignItems: "center", justifyContent: "center" }}>{r.foto ? <Image src={r.foto} alt="" fill sizes="44px" /> : <Ic n={r.acao.icone} t={20} />}</span>
              <span style={{ flex: 1, lineHeight: 1.25 }}><span style={{ display: "block", fontSize: 15, fontWeight: 600 }}>{r.nome}</span>{r.sub && <span style={{ fontSize: 13, color: "var(--suave)" }}>{r.sub}</span>}</span>
              <Ic n="avancar" t={18} />
            </BotaoAcao>
          ))}
          <button type="button" className={s.resultado} onClick={() => { const t = busca.trim(); setBusca(""); perguntar(t); }}>
            <span className={s.bolinha} style={{ width: 44, height: 44, background: "#111", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Brilho /></span>
            <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Perguntar “{busca.trim()}” à Orbi</span>
            <Ic n="avancar" t={18} />
          </button>
        </div>
      )}

      <div className={s.pilulas}>
        {pilulas.map((i) => <button key={i.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} onClick={() => abrir("item", i.id)}><span className={s.bolinha}>{i.fotos[0] && <Image src={i.fotos[0]} alt="" fill sizes="40px" />}</span>{i.titulo.split(" ")[0]}</button>)}
      </div>

      {principal && (
        <button type="button" className={`${s.foto} ${s.sombra} ${s.toque}`} style={{ height: 330, borderRadius: 36 }} onClick={() => abrir("item", principal.id)}>
          {principal.fotos[0] && <Image src={principal.fotos[0]} alt="" fill sizes="440px" priority />}
          <span className={s.etiqueta}>Mais procurado</span>
          <span className={s.sobre} style={{ right: 84, bottom: 20 }}>
            <span style={{ display: "block", fontSize: 28, fontWeight: 700, letterSpacing: "-.02em" }}>{principal.titulo}</span>
            {principal.descricao && <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 14, lineHeight: 1.4, marginTop: 4 }}>{principal.descricao}</span>}
          </span>
          <span className={s.redondo} style={{ position: "absolute", zIndex: 1, right: 18, bottom: 20, color: "#111" }}><Ic n="avancar" /></span>
        </button>
      )}

      <Bolinhas d={d} />

      {ocasioes.length > 0 && (
        <section>
          <div className={s.linhaTitulo} style={{ marginBottom: 12 }}><h2 className={s.h2}>Para celebrar</h2></div>
          <div className={s.grade}>{ocasioes.map((i, n) => <CardFoto key={i.id} nome={i.titulo} sub={i.preco != null ? reais(i.preco) : null} foto={i.fotos[0] ?? null} largo={ocasioes.length % 2 === 1 && n === 0} onClick={() => abrir("item", i.id)} />)}</div>
        </section>
      )}

      {d.vouchers[0] && (
        <button type="button" className={`${s.card} ${s.toque} ${s.linha}`} onClick={() => abrir("voucher", d.vouchers[0].id)}>
          <span className={s.bolinha} style={{ width: 60, height: 60 }}>{d.vouchers[0].foto && <Image src={d.vouchers[0].foto} alt="" fill sizes="60px" />}</span>
          <span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 13, color: "var(--suave)" }}>Voucher cortesia</span><span style={{ fontSize: 17, fontWeight: 700 }}>{d.vouchers[0].titulo}</span></span>
          <Ic n="avancar" />
        </button>
      )}
      <Rodape d={d} />
    </div>
  );
}
