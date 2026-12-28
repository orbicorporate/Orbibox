"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { VoucherQRCode } from "@/components/mobile/VoucherQRCode";
import { nomeFeriado } from "@/lib/feriados";
import { numeroWa } from "@/lib/whatsapp";
import s from "./vitrine.module.css";

export type Item = { id: string; titulo: string; descricao: string | null; preco: number | null; fotos: string[] };
export type Prato = { id: string; nome: string; descricao: string | null; foto: string | null; preco: number | null };
export type Voucher = { id: string; titulo: string; descricao: string | null; foto: string | null; dias: number | null; total: number | null; restam: number | null };
export type Dados = {
  nome: string; slug: string; logo: string | null; endereco: string | null; whatsapp: string | null; instagram: string | null; aberto: boolean; horario: string;
  itens: Item[]; secoes: { id: string; nome: string; pratos: Prato[] }[]; pdf: string | null; vouchers: Voucher[];
  gift: { foto: string | null; minimo: number } | null;
  reserva: { dias: number[]; abre: string; fecha: string; intervalo_min: number; max_pessoas: number; dias_a_frente: number; antecedencia_min: number; aviso: string | null; datas_fechadas: string[] | null; fechar_feriados?: boolean | null } | null;
};

/* ---------- ícones: um traço só, mesma espessura ---------- */
const I = {
  inicio: "M4 11.2 12 4.5l8 6.7V20h-5.5v-5.2h-5V20H4z",
  cardapio: "M7.5 3.5v7.2a2.2 2.2 0 0 0 2.2 2.2M5.3 3.5v5.2a2.2 2.2 0 0 0 2.2 2.2M9.7 3.5v5.2a2.2 2.2 0 0 1-2.2 2.2m0 0v9.6M17.5 20.5v-6.2m0 0h-2.8V8.2c0-2.6 1.2-4.3 2.8-4.7z",
  reserva: "M4.5 6.5h15v13h-15zM8.3 4v4.5M15.7 4v4.5M4.5 11h15M9.5 15.3l1.8 1.8 3.4-3.5",
  oferta: "M4 6.5h16v3.6a2 2 0 0 0 0 3.8v3.6H4v-3.6a2 2 0 0 0 0-3.8zM14 9v1.4M14 13.6V15",
  presente: "M4.5 11.5h15v8.5h-15zM3.5 7.8h17v3.7h-17zM12 7.8V20M12 7.8C10 3.4 5.9 4.3 7 7.8M12 7.8c2-4.4 6.1-3.5 5 0",
  lupa: "M11 17.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.4-4.4",
  voltar: "M14.5 5.5 8 12l6.5 6.5",
  avancar: "M9.5 5.5 16 12l-6.5 6.5",
  fechar: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  mapa: "M12 21s6.8-6.3 6.8-11.2a6.8 6.8 0 0 0-13.6 0C5.2 14.7 12 21 12 21zM12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z",
  balao: "M20 11.6a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.6z",
  compartilhar: "M12 14.5V4M8 7.5 12 3.8l4 3.7M6 11.5v8h12v-8",
  baixar: "M12 4v10.5M8 11l4 3.8 4-3.8M5 19.5h14",
  mais: "M12 5.5v13M5.5 12h13",
  menos: "M5.5 12h13",
  instagram: "M8.5 4h7A4.5 4.5 0 0 1 20 8.5v7a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5v-7A4.5 4.5 0 0 1 8.5 4zM12 15.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM16.7 7.3h.01",
};
type NomeIcone = keyof typeof I;
function Ic({ n, t = 22 }: { n: NomeIcone; t?: number }) {
  return <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flex: "none" }}><path d={I[n]} /></svg>;
}
const Brilho = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M11 3l2.2 6.3L19.5 11.5l-6.3 2.2L11 20l-2.2-6.3L2.5 11.5l6.3-2.2zM19 2.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" /></svg>;

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v % 1 ? 2 : 0 });
const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const zap = (d: Dados, texto: string) => `https://wa.me/${numeroWa(d.whatsapp)}?text=${encodeURIComponent(texto)}`;
const mascaraTel = (v: string) => {
  const n = v.replace(/\D/g, "").slice(0, 11);
  if (n.length <= 2) return n;
  const corte = n.length > 10 ? 7 : 6;
  return `(${n.slice(0, 2)}) ${n.slice(2, corte)}${n.length > corte ? `-${n.slice(corte)}` : ""}`;
};

/* ---------- navegação: cada tela tem endereço, e o voltar do celular funciona ---------- */
const AVISO = "vitrine:rota";
const assinar = (f: () => void) => {
  window.addEventListener("popstate", f);
  window.addEventListener(AVISO, f);
  return () => { window.removeEventListener("popstate", f); window.removeEventListener(AVISO, f); };
};
let abertas = 0;
function ir(rota: string) {
  const folha = rota.includes("/");
  window.history.pushState(null, "", rota ? `#${rota}` : window.location.pathname);
  if (folha) abertas++; else { abertas = 0; window.scrollTo(0, 0); }
  window.dispatchEvent(new Event(AVISO));
}
function fecharFolha() {
  if (abertas > 0) { abertas--; window.history.back(); return; }
  ir(window.location.hash.slice(1).split("/")[0]);
}

const ABAS: { id: string; nome: string; icone: NomeIcone }[] = [
  { id: "", nome: "Início", icone: "inicio" },
  { id: "cardapio", nome: "Cardápio", icone: "cardapio" },
  { id: "reservar", nome: "Reservar", icone: "reserva" },
  { id: "ofertas", nome: "Ofertas", icone: "oferta" },
  { id: "presente", nome: "Presente", icone: "presente" },
];

export function VitrineNova({ d }: { d: Dados }) {
  const hash = useSyncExternalStore(assinar, () => window.location.hash.slice(1), () => "");
  const [tela, tipo, id] = hash.split("/");
  const abas = ABAS.filter((a) => (a.id !== "presente" || d.gift) && (a.id !== "reservar" || d.reserva) && (a.id !== "cardapio" || d.secoes.length));

  const aberto: Item | null = tipo === "item" ? d.itens.find((i) => i.id === id) ?? null
    : tipo === "prato" ? (() => { const p = d.secoes.flatMap((x) => x.pratos).find((x) => x.id === id); return p ? { id: p.id, titulo: p.nome, descricao: p.descricao, preco: p.preco, fotos: p.foto ? [p.foto] : [] } : null; })()
    : null;
  const voucher = tipo === "voucher" ? d.vouchers.find((v) => v.id === id) ?? null : null;

  return (
    <div className={s.palco}>
      <main className={s.coluna}>
        {tela === "cardapio" ? <Cardapio d={d} />
          : tela === "ofertas" ? <Ofertas d={d} />
          : tela === "presente" && d.gift ? <Presente d={d} gift={d.gift} />
          : tela === "reservar" && d.reserva ? <Reservar d={d} cfg={d.reserva} />
          : <Inicio d={d} />}
      </main>
      <nav className={s.nav} aria-label="Menu" style={{ gridTemplateColumns: `repeat(${abas.length}, 1fr)` }}>
        {abas.map((a) => {
          const on = (tela || "") === a.id;
          return <button key={a.id} type="button" onClick={() => ir(a.id)} aria-current={on ? "page" : undefined} className={`${s.aba} ${on ? s.abaOn : ""}`}><Ic n={a.icone} />{a.nome}</button>;
        })}
      </nav>
      {aberto && <FolhaItem key={aberto.id} d={d} item={aberto} base={tela} />}
      {voucher && <FolhaVoucher key={voucher.id} d={d} v={voucher} />}
    </div>
  );
}

/* ---------- início ---------- */
function Inicio({ d }: { d: Dados }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const achar = (re: RegExp) => d.itens.find((i) => re.test(semAcento(i.titulo)));
  const principal = achar(/rodizio/) ?? d.itens[0];
  const pilulas = [achar(/rodizio/), achar(/buffet/), achar(/drink/), achar(/sobremesa/), achar(/adega/)].filter((i): i is Item => !!i);
  const ocasioes = [achar(/natal/), achar(/ano novo/), achar(/pacote/), achar(/evento/)].filter((i): i is Item => !!i);
  const [copiado, setCopiado] = useState(false);

  const q = semAcento(busca.trim());
  const resultados = useMemo(() => {
    if (q.length < 2) return [];
    const acoes = [
      { chave: "reservar mesa reserva horario", rota: "reservar", nome: "Reservar mesa", icone: "reserva" as NomeIcone, ok: !!d.reserva },
      { chave: "presente gift card vale", rota: "presente", nome: "Dar um presente", icone: "presente" as NomeIcone, ok: !!d.gift },
      { chave: "oferta voucher cortesia desconto", rota: "ofertas", nome: "Ver ofertas", icone: "oferta" as NomeIcone, ok: true },
    ].filter((a) => a.ok && a.chave.includes(q)).map((a) => ({ rota: a.rota, nome: a.nome, sub: null as string | null, foto: null as string | null, icone: a.icone }));
    const itens = d.itens.filter((i) => semAcento(`${i.titulo} ${i.descricao ?? ""}`).includes(q)).map((i) => ({ rota: `/item/${i.id}`, nome: i.titulo, sub: null, foto: i.fotos[0] ?? null, icone: "cardapio" as NomeIcone }));
    const pratos = d.secoes.flatMap((x) => x.pratos.filter((p) => semAcento(`${p.nome} ${p.descricao ?? ""} ${x.nome}`).includes(q)).map((p) => ({ rota: `/prato/${p.id}`, nome: p.nome, sub: x.nome, foto: p.foto, icone: "cardapio" as NomeIcone })));
    return [...acoes, ...itens, ...pratos].slice(0, 6);
  }, [q, d]);

  const chatOrbi = `/${d.slug}?chat=1${busca.trim() ? `&msg=${encodeURIComponent(busca.trim())}` : ""}`;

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
        <div style={{ flex: 1, lineHeight: 1.3, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{d.nome}</div>
          <div style={{ fontSize: 13, color: "var(--suave)", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: d.aberto ? "#17864a" : "#9a9a9a" }} />{copiado ? "Link copiado" : d.horario}
          </div>
        </div>
        <button type="button" className={s.redondo} style={{ justifyContent: "center" }} aria-label="Compartilhar" onClick={compartilhar}><Ic n="compartilhar" /></button>
      </header>

      <h1 className={s.h1}>O que vamos <b>celebrar</b> hoje?</h1>

      <form className={s.busca} role="search" onSubmit={(e) => { e.preventDefault(); router.push(chatOrbi); }}>
        <span style={{ color: "var(--suave)", display: "flex" }}><Ic n="lupa" t={20} /></span>
        <input aria-label="Buscar ou perguntar" placeholder="Picanha, reserva..." value={busca} onChange={(e) => setBusca(e.target.value)} enterKeyHint="search" autoComplete="off" />
        <button type="submit" className={s.botaoEscuro}><Brilho />Orbi IA</button>
      </form>

      {q.length >= 2 && (
        <div className={s.resultados} aria-live="polite">
          {resultados.map((r) => (
            <button key={r.rota} type="button" className={s.resultado} onClick={() => ir(r.rota)}>
              <span className={s.bolinha} style={{ width: 44, height: 44, background: "#efefef", display: "flex", alignItems: "center", justifyContent: "center" }}>{r.foto ? <Image src={r.foto} alt="" fill sizes="44px" /> : <Ic n={r.icone} t={20} />}</span>
              <span style={{ flex: 1, lineHeight: 1.25 }}><span style={{ display: "block", fontSize: 15, fontWeight: 600 }}>{r.nome}</span>{r.sub && <span style={{ fontSize: 13, color: "var(--suave)" }}>{r.sub}</span>}</span>
              <Ic n="avancar" t={18} />
            </button>
          ))}
          <a className={s.resultado} href={chatOrbi}>
            <span className={s.bolinha} style={{ width: 44, height: 44, background: "#111", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Brilho /></span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Perguntar “{busca.trim()}” à Orbi</span>
            <Ic n="avancar" t={18} />
          </a>
        </div>
      )}

      <div className={s.pilulas}>
        {pilulas.map((i) => <button key={i.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} onClick={() => ir(`/item/${i.id}`)}><span className={s.bolinha}>{i.fotos[0] && <Image src={i.fotos[0]} alt="" fill sizes="40px" />}</span>{i.titulo.split(" ")[0]}</button>)}
      </div>

      {principal && (
        <section aria-label="Em destaque" style={{ position: "relative" }}>
          <button type="button" className={`${s.foto} ${s.sombra} ${s.toque}`} style={{ height: 330, borderRadius: 36 }} onClick={() => ir(`/item/${principal.id}`)}>
            {principal.fotos[0] && <Image src={principal.fotos[0]} alt="" fill sizes="440px" priority />}
            <span className={s.etiqueta}>Mais procurado</span>
            <span className={s.sobre} style={{ right: d.reserva ? 92 : 18, bottom: 20 }}>
              <span style={{ display: "block", fontSize: 28, fontWeight: 700, letterSpacing: "-.02em" }}>{principal.titulo}</span>
              {principal.descricao && <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 14, lineHeight: 1.4, marginTop: 4 }}>{principal.descricao}</span>}
            </span>
          </button>
          {d.reserva && <button type="button" aria-label="Reservar mesa" className={`${s.redondo} ${s.roxo}`} style={{ position: "absolute", right: 18, bottom: 18, width: 60, height: 60, justifyContent: "center" }} onClick={() => ir("reservar")}><Ic n="reserva" t={26} /></button>}
        </section>
      )}

      {ocasioes.length > 0 && (
        <section>
          <div className={s.linhaTitulo} style={{ marginBottom: 12 }}><h2 className={s.h2}>Para celebrar</h2></div>
          <div className={s.grade}>
            {ocasioes.map((i, n) => <CardFoto key={i.id} nome={i.titulo} sub={i.preco != null ? reais(i.preco) : null} foto={i.fotos[0] ?? null} largo={ocasioes.length % 2 === 1 && n === 0} onClick={() => ir(`/item/${i.id}`)} />)}
          </div>
        </section>
      )}

      {d.vouchers[0] && (
        <button type="button" className={`${s.card} ${s.toque}`} style={{ display: "flex", alignItems: "center", gap: 14 }} onClick={() => ir(`/voucher/${d.vouchers[0].id}`)}>
          <span className={s.bolinha} style={{ width: 60, height: 60 }}>{d.vouchers[0].foto && <Image src={d.vouchers[0].foto} alt="" fill sizes="60px" />}</span>
          <span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 13, color: "var(--suave)" }}>Voucher cortesia</span><span style={{ fontSize: 17, fontWeight: 700 }}>{d.vouchers[0].titulo}</span></span>
          <Ic n="avancar" />
        </button>
      )}

      <div className={s.atalhos} style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        {d.whatsapp && <a className={s.atalho} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}`)} target="_blank" rel="noopener noreferrer"><span className={s.redondo}><Ic n="balao" /></span>WhatsApp</a>}
        {d.endereco && <a className={s.atalho} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.endereco)}`} target="_blank" rel="noopener noreferrer"><span className={s.redondo}><Ic n="mapa" /></span>Como chegar</a>}
        {d.instagram && <a className={s.atalho} href={d.instagram} target="_blank" rel="noopener noreferrer"><span className={s.redondo}><Ic n="instagram" /></span>Instagram</a>}
      </div>
    </div>
  );
}

function CardFoto({ nome, sub, foto, largo, alto = 196, onClick }: { nome: string; sub?: string | null; foto: string | null; largo?: boolean; alto?: number; onClick: () => void }) {
  return (
    <button type="button" className={`${s.foto} ${s.sombra} ${s.toque}`} style={{ height: alto, borderRadius: 28, gridColumn: largo ? "1 / -1" : undefined }} onClick={onClick}>
      {foto && <Image src={foto} alt="" fill sizes={largo ? "440px" : "220px"} />}
      <span className={s.sobre} style={{ left: 16, right: 16, bottom: 14 }}>
        <span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{nome}</span>
        {sub && <span style={{ fontSize: 14 }}>{sub}</span>}
      </span>
    </button>
  );
}

/* ---------- cardápio ---------- */
function Cardapio({ d }: { d: Dados }) {
  const [ativa, setAtiva] = useState(d.secoes[0]?.id);
  const trilho = useRef<HTMLDivElement>(null);
  const travado = useRef(false);

  // A categoria marcada acompanha a rolagem da página.
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      if (travado.current) return;
      const v = es.filter((e) => e.isIntersecting)[0];
      const alvo = (v?.target as HTMLElement | undefined)?.dataset.secao;
      if (alvo) setAtiva(alvo);
    }, { rootMargin: "-120px 0px -70% 0px" });
    document.querySelectorAll("[data-secao]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const t = trilho.current, b = t?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (t && b) t.scrollTo({ left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2 });
  }, [ativa]);

  function escolher(id: string) {
    travado.current = true;
    setTimeout(() => { travado.current = false; }, 400);
    setAtiva(id);
    const el = document.querySelector(`[data-secao="${id}"]`);
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 88);
  }

  return (
    <div className={s.tela}>
      <h1 className={s.h1}>Do <b>corte nobre</b> ao mar</h1>
      {d.pdf && <a href={d.pdf} target="_blank" rel="noopener noreferrer" className={s.pilula} style={{ alignSelf: "flex-start" }}><Ic n="baixar" t={19} />Cardápio em PDF</a>}
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#f2f2f2", margin: "-6px -20px", padding: "10px 20px" }}>
        <div className={s.pilulas} ref={trilho} style={{ position: "relative" }}>
          {d.secoes.map((x) => <button key={x.id} type="button" aria-pressed={ativa === x.id} className={`${s.pilula} ${ativa === x.id ? s.pilulaOn : ""}`} onClick={() => escolher(x.id)}>{x.nome}</button>)}
        </div>
      </div>
      {d.secoes.map((x) => {
        const com = x.pratos.filter((p) => p.foto), sem = x.pratos.filter((p) => !p.foto);
        return (
          <section key={x.id} data-secao={x.id} style={{ marginBottom: 12 }}>
            <div className={s.linhaTitulo} style={{ marginBottom: 10 }}><h2 className={s.h2}>{x.nome}</h2><span style={{ fontSize: 14, color: "var(--suave)" }}>{x.pratos.length}</span></div>
            <div className={s.grade}>
              {com.map((p, n) => <CardFoto key={p.id} nome={p.nome} sub={p.preco != null ? reais(p.preco) : null} foto={p.foto} alto={com.length % 2 === 1 && n === 0 ? 220 : 176} largo={com.length % 2 === 1 && n === 0} onClick={() => ir(`cardapio/prato/${p.id}`)} />)}
            </div>
            {sem.length > 0 && <p className={s.apoio} style={{ marginTop: com.length ? 12 : 0, fontSize: 15 }}>{com.length ? "Também tem " : ""}{sem.map((p) => p.nome).join(", ")}.</p>}
          </section>
        );
      })}
    </div>
  );
}

/* ---------- folhas (item e voucher) ---------- */
function Folha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") fecharFolha();
      if (e.key !== "Tab" || !ref.current) return;
      const f = ref.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input, textarea");
      const p = f[0], u = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === p || document.activeElement === ref.current)) { e.preventDefault(); u?.focus(); }
      else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p?.focus(); }
    };
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("keydown", tecla); document.body.style.overflow = rolagem; antes?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <div className={s.folha}>
      <button type="button" className={s.fundo} aria-label="Fechar" tabIndex={-1} onClick={fecharFolha} />
      <div ref={ref} className={s.painel} role="dialog" aria-modal="true" aria-label={rotulo} tabIndex={-1}>
        <div style={{ position: "sticky", top: 0, height: 0, zIndex: 4 }}><button type="button" className={`${s.redondo} ${s.fechar}`} style={{ justifyContent: "center" }} aria-label="Fechar" onClick={fecharFolha}><Ic n="fechar" /></button></div>
        {children}
      </div>
    </div>
  );
}

function FolhaItem({ d, item, base }: { d: Dados; item: Item; base: string }) {
  const [foto, setFoto] = useState(0);
  const outros = d.itens.filter((i) => i.id !== item.id && i.fotos[0]).slice(0, 5);
  return (
    <Folha rotulo={item.titulo}>
      {item.fotos.length > 0 && (
        <div style={{ position: "relative" }}>
          <div className={s.galeria} onScroll={(e) => setFoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {item.fotos.map((f, n) => <span key={f} className={s.foto} style={{ height: "min(420px, 52dvh)" }}><Image src={f} alt={n === 0 ? item.titulo : `${item.titulo}, foto ${n + 1}`} fill sizes="440px" loading={n === 0 ? "eager" : "lazy"} /></span>)}
          </div>
          {item.fotos.length > 1 && <span className={s.etiqueta} style={{ top: "auto", bottom: 14 }}>{foto + 1} de {item.fotos.length}</span>}
        </div>
      )}
      <div className={s.painelCorpo} style={item.fotos.length ? undefined : { paddingTop: 76 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 30, lineHeight: 1.12, letterSpacing: "-.03em", fontWeight: 700 }}>{item.titulo}</h2>
          {item.preco != null && <p style={{ margin: "8px 0 0", fontSize: 20, fontWeight: 600 }}>{reais(item.preco)}</p>}
        </div>
        {item.descricao && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: "#3f3f3f", whiteSpace: "pre-line" }}>{item.descricao}</p>}
        {outros.length > 0 && (
          <div>
            <h3 style={{ margin: "4px 0 12px", fontSize: 15, fontWeight: 700 }}>Veja também</h3>
            <div className={s.pilulas}>{outros.map((i) => <button key={i.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} onClick={() => { window.history.replaceState(null, "", `#${base}/item/${i.id}`); window.dispatchEvent(new Event(AVISO)); }}><span className={s.bolinha}><Image src={i.fotos[0]} alt="" fill sizes="40px" /></span>{i.titulo}</button>)}</div>
          </div>
        )}
      </div>
      <div className={s.rodape}>
        {d.whatsapp && <a className={s.redondo} style={{ width: 56, height: 56 }} aria-label="Perguntar no WhatsApp" href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}. Quero saber mais sobre ${item.titulo}.`)} target="_blank" rel="noopener noreferrer"><Ic n="balao" /></a>}
        {d.reserva && <button type="button" className={s.botaoEscuro} style={{ flex: 1, minHeight: 56, borderRadius: 28, justifyContent: "center" }} onClick={() => ir("reservar")}>Reservar mesa</button>}
      </div>
    </Folha>
  );
}

/* ---------- ofertas ---------- */
function Bilhete({ v, children }: { v: Voucher; children: ReactNode }) {
  return (
    <article className={s.bilhete}>
      {v.foto && <span className={s.foto} style={{ height: 230 }}><Image src={v.foto} alt="" fill sizes="440px" /><span className={s.etiqueta}>Cortesia</span></span>}
      <div style={{ padding: "20px 22px 18px" }}>
        <h2 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: "-.02em" }}>{v.titulo}</h2>
        {v.descricao && <p className={s.apoio} style={{ marginTop: 6 }}>{v.descricao}</p>}
      </div>
      <div className={s.corte} />
      <div style={{ padding: "18px 22px 20px" }}>{children}</div>
    </article>
  );
}

function Ofertas({ d }: { d: Dados }) {
  return (
    <div className={s.tela}>
      <h1 className={s.h1}>Um <b>mimo</b> da casa para você</h1>
      {d.vouchers.map((v) => (
        <Bilhete key={v.id} v={v}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ flex: 1 }}>
              {v.restam != null && v.total ? (
                <><p style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600 }}>{v.restam > 0 ? `Restam ${v.restam} de ${v.total}` : "Esgotado"}</p><div className={s.medidor}><i style={{ width: `${(v.restam / v.total) * 100}%` }} /></div></>
              ) : <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Pegue e use no restaurante</p>}
            </div>
            <button type="button" disabled={v.restam === 0} className={`${s.botaoEscuro} ${v.restam === 0 ? "" : s.roxo}`} onClick={() => ir(`ofertas/voucher/${v.id}`)}><Ic n="oferta" t={20} />Pegar</button>
          </div>
        </Bilhete>
      ))}
      {d.vouchers.length === 0 && <div className={s.card} style={{ textAlign: "center", padding: 32 }}><p style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Nenhum voucher agora</p><p className={s.apoio} style={{ marginTop: 6 }}>Volte em breve.</p></div>}
      {d.gift && (
        <button type="button" className={`${s.card} ${s.toque}`} style={{ display: "flex", alignItems: "center", gap: 14 }} onClick={() => ir("presente")}>
          <span className={s.redondo} style={{ background: "#f0f0f0", justifyContent: "center" }}><Ic n="presente" /></span>
          <span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>Gift card</span><span style={{ fontSize: 14, color: "var(--suave)" }}>A partir de {reais(d.gift.minimo)}</span></span>
          <Ic n="avancar" />
        </button>
      )}
    </div>
  );
}

function FolhaVoucher({ d, v }: { d: Dados; v: Voucher }) {
  const [nome, setNome] = useState("");
  const [tel, setTel] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pego, setPego] = useState(false);
  function pegar() {
    if (!nome.trim()) return setErro("Diga seu nome.");
    if (tel.replace(/\D/g, "").length < 10) return setErro("Digite o WhatsApp com DDD.");
    setErro(null); setPego(true);
  }
  if (pego) return (
    <Folha rotulo="Seu voucher">
      <div className={s.painelCorpo} style={{ paddingTop: 30, alignItems: "center", textAlign: "center" }}>
        <Check />
        <div><h2 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-.02em" }}>Voucher na mão</h2><p className={s.apoio} style={{ marginTop: 6 }}>{v.titulo}. {v.dias ? `Use em até ${v.dias} dias. ` : ""}Mostre ao garçom.</p></div>
        <VoucherQRCode code="PREVIA" size={180} legenda={null} />
        <Teste />
        <button type="button" className={s.botaoEscuro} style={{ width: "100%", minHeight: 56, borderRadius: 28 }} onClick={() => ir("reservar")}>Reservar mesa</button>
      </div>
    </Folha>
  );
  return (
    <Folha rotulo={`Pegar voucher ${v.titulo}`}>
      {v.foto && <span className={s.foto} style={{ height: 220 }}><Image src={v.foto} alt="" fill sizes="440px" /><span className={s.etiqueta}>Cortesia</span></span>}
      <form onSubmit={(e) => { e.preventDefault(); pegar(); }}>
        <div className={s.painelCorpo} style={v.foto ? undefined : { paddingTop: 76 }}>
          <div><h2 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: "-.02em" }}>{v.titulo}</h2><p className={s.apoio} style={{ marginTop: 6 }}>{v.descricao ?? (v.dias ? `Válido por ${v.dias} dias depois de pegar.` : `Use na ${d.nome}.`)}</p></div>
          <label className={s.campo}><span>Seu nome</span><input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="given-name" /></label>
          <label className={s.campo}><span>WhatsApp</span><input value={tel} onChange={(e) => setTel(mascaraTel(e.target.value))} inputMode="tel" autoComplete="tel-national" placeholder="(11) 90000-0000" /></label>
          {erro && <p className={s.erro} role="alert">{erro}</p>}
        </div>
        <div className={s.rodape}><button type="submit" className={s.botaoEscuro} style={{ flex: 1, minHeight: 56, borderRadius: 28 }}>Pegar voucher</button></div>
      </form>
    </Folha>
  );
}

/* ---------- presente ---------- */
function Presente({ d, gift }: { d: Dados; gift: { foto: string | null; minimo: number } }) {
  const opcoes = [1, 1.5, 2].map((m) => Math.round((gift.minimo * m) / 10) * 10);
  const [valor, setValor] = useState<number | null>(opcoes[0]);
  const [outro, setOutro] = useState("");
  const [para, setPara] = useState("");
  const [de, setDe] = useState("");
  const [recado, setRecado] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const total = valor ?? (Number(outro) || 0);

  const cartao = (
    <div className={s.gift}>
      {gift.foto && <Image src={gift.foto} alt="" fill sizes="440px" style={{ objectFit: "cover" }} priority />}
      <div style={{ top: 20, display: "flex", alignItems: "center", gap: 10 }}>{d.logo && <span className={s.bolinha} style={{ width: 40, height: 40, background: "#fff" }}><Image src={d.logo} alt="" fill sizes="40px" /></span>}<span style={{ fontSize: 15, fontWeight: 700 }}>{d.nome}</span></div>
      <div style={{ bottom: 18, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, lineHeight: 1.2 }}>
        <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 13 }}>{para.trim() ? "Para" : "Gift card"}</span><span style={{ display: "block", fontSize: 18, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{para.trim() || "Para você"}</span></span>
        <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-.02em", whiteSpace: "nowrap" }}>{reais(total)}</span>
      </div>
    </div>
  );

  function criar() {
    if (total < gift.minimo) return setErro(`O valor mínimo é ${reais(gift.minimo)}.`);
    setErro(null); setFeito(true); window.scrollTo(0, 0);
  }

  if (feito) return (
    <div className={s.tela}><div className={s.feito}>
      <Check />
      <h1 className={s.h1}>Presente <b>pronto</b></h1>
      {cartao}
      <p className={s.apoio}>{d.nome} confirma o pagamento no WhatsApp e libera o cartão para você enviar.</p>
      <Teste />
      <button type="button" className={s.botaoEscuro} style={{ minHeight: 56, borderRadius: 28 }} onClick={() => ir("")}>Voltar ao início</button>
    </div></div>
  );

  return (
    <div className={`${s.tela} ${s.comBarra}`}>
      <h1 className={s.h1}>Presenteie com um <b>grande jantar</b></h1>
      {cartao}
      <div>
        <h2 className={s.h2} style={{ marginBottom: 12 }}>Valor</h2>
        <div className={s.valores} role="group" aria-label="Valor">
          {opcoes.map((o) => <button key={o} type="button" aria-pressed={valor === o} className={`${s.pilula} ${valor === o ? s.pilulaOn : ""}`} onClick={() => { setValor(o); setErro(null); }}>{reais(o)}</button>)}
          <button type="button" aria-pressed={valor === null} className={`${s.pilula} ${valor === null ? s.pilulaOn : ""}`} onClick={() => setValor(null)}>Outro</button>
        </div>
        {valor === null && <label className={s.campo} style={{ marginTop: 12 }}><span>A partir de {reais(gift.minimo)}</span><input autoFocus inputMode="numeric" value={outro} onChange={(e) => { setOutro(e.target.value.replace(/\D/g, "").slice(0, 5)); setErro(null); }} placeholder="R$" /></label>}
        {erro && <p className={s.erro} role="alert" style={{ marginTop: 10 }}>{erro}</p>}
      </div>
      <div className={s.grade}>
        <label className={s.campo}><span>Para</span><input value={para} onChange={(e) => setPara(e.target.value.slice(0, 40))} autoComplete="off" /></label>
        <label className={s.campo}><span>De</span><input value={de} onChange={(e) => setDe(e.target.value.slice(0, 40))} autoComplete="given-name" /></label>
      </div>
      <label className={s.campo}><span>Recado (opcional)</span><textarea rows={3} value={recado} onChange={(e) => setRecado(e.target.value.slice(0, 200))} /></label>
      <div className={s.barra}><span className={s.barraTexto}>Gift card<b>{reais(total)}</b></span><button type="button" className={`${s.botaoEscuro}`} onClick={criar}><span className={s.roxo} style={{ width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginLeft: -8 }}><Ic n="presente" t={17} /></span>Criar presente</button></div>
    </div>
  );
}

/* ---------- reservar ---------- */
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const p2 = (n: number) => String(n).padStart(2, "0");
const chave = (x: Date) => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`;
const min = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
const hora = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? p2(m % 60) : ""}`;
/** Agora no horário de Brasília, onde o restaurante está. */
function agoraBR() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return new Date(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
}

function Reservar({ d, cfg }: { d: Dados; cfg: NonNullable<Dados["reserva"]> }) {
  const [agora] = useState(agoraBR);
  const horas = useMemo(() => { const o: number[] = []; for (let m = min(cfg.abre); m <= min(cfg.fecha); m += cfg.intervalo_min) o.push(m); return o; }, [cfg]);
  const livre = (x: Date, m: number) => new Date(x.getFullYear(), x.getMonth(), x.getDate(), 0, m).getTime() >= agora.getTime() + cfg.antecedencia_min * 60000;
  const dias = useMemo(() => {
    const o: Date[] = [];
    for (let i = 0; i <= cfg.dias_a_frente && o.length < 21; i++) {
      const x = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
      if (!cfg.dias.includes(x.getDay()) || cfg.datas_fechadas?.includes(chave(x)) || (cfg.fechar_feriados && nomeFeriado(chave(x)))) continue;
      // Hoje só aparece se ainda houver horário livre.
      if (new Date(x.getFullYear(), x.getMonth(), x.getDate(), 0, min(cfg.fecha)).getTime() >= agora.getTime() + cfg.antecedencia_min * 60000) o.push(x);
    }
    return o;
  }, [cfg, agora]);
  const [dia, setDia] = useState<Date | undefined>(dias[0]);
  const [m, setM] = useState<number | null>(null);
  const [pessoas, setPessoas] = useState(2);
  const [nome, setNome] = useState("");
  const [tel, setTel] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const contato = useRef<HTMLInputElement>(null);

  const turnos = [{ nome: "Almoço", horas: horas.filter((h) => h < 17 * 60) }, { nome: "Jantar", horas: horas.filter((h) => h >= 17 * 60) }].filter((t) => t.horas.length);
  const quando = dia ? `${DIAS[dia.getDay()]}, ${dia.getDate()} ${MESES[dia.getMonth()]}` : "";
  const gente = `${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}`;

  function reservar() {
    if (m === null) return;
    if (!nome.trim()) { setErro("Diga seu nome para a reserva."); contato.current?.focus(); return; }
    const n = tel.replace(/\D/g, "");
    if (n && n.length < 10) return setErro("Digite o WhatsApp com DDD ou deixe em branco.");
    setErro(null); setFeito(true); window.scrollTo(0, 0);
  }

  if (feito && m !== null) return (
    <div className={s.tela}><div className={s.feito}>
      <Check />
      <h1 className={s.h1}>Pedido <b>enviado</b></h1>
      <div className={s.card} style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", justifyContent: "space-between", padding: "20px 22px", lineHeight: 1.3 }}>
        {[["Dia", quando], ["Horário", hora(m)], ["Mesa", gente]].map(([a, b]) => <span key={a}><span style={{ display: "block", fontSize: 13, color: "var(--suave)" }}>{a}</span><span style={{ fontSize: 16, fontWeight: 700 }}>{b}</span></span>)}
      </div>
      <p className={s.apoio}>{d.nome} confirma no seu WhatsApp.</p>
      <Teste />
      <div style={{ display: "flex", gap: 10 }}>
        {d.endereco && <a className={s.pilula} style={{ minHeight: 56, borderRadius: 28 }} href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(d.endereco)}`} target="_blank" rel="noopener noreferrer"><Ic n="mapa" t={20} />Rota</a>}
        <button type="button" className={s.botaoEscuro} style={{ flex: 1, minHeight: 56, borderRadius: 28 }} onClick={() => ir("")}>Voltar ao início</button>
      </div>
    </div></div>
  );

  return (
    <div className={`${s.tela} ${s.comBarra}`}>
      <h1 className={s.h1}>Sua <b>mesa</b> está esperando</h1>

      <div className={s.card} style={{ display: "flex", alignItems: "center", padding: "12px 12px 12px 22px" }}>
        <span style={{ flex: 1, fontSize: 16, fontWeight: 700 }} aria-live="polite">{gente}</span>
        <button type="button" className={s.redondo} style={{ background: "#f0f0f0", justifyContent: "center" }} aria-label="Menos uma pessoa" disabled={pessoas <= 1} onClick={() => setPessoas((n) => Math.max(1, n - 1))}><Ic n="menos" /></button>
        <button type="button" className={s.redondo} style={{ background: "#f0f0f0", justifyContent: "center", marginLeft: 8 }} aria-label="Mais uma pessoa" disabled={pessoas >= cfg.max_pessoas} onClick={() => setPessoas((n) => Math.min(cfg.max_pessoas, n + 1))}><Ic n="mais" /></button>
      </div>
      {pessoas >= cfg.max_pessoas && d.whatsapp && <a className={s.link} style={{ margin: "-14px 0 -12px 22px" }} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}. Quero uma mesa para mais de ${cfg.max_pessoas} pessoas.`)} target="_blank" rel="noopener noreferrer">Grupo maior? Fale no WhatsApp</a>}

      <div>
        <h2 className={s.h2} style={{ marginBottom: 12 }}>Dia</h2>
        <div className={s.pilulas}>
          {dias.map((x) => {
            const on = !!dia && chave(x) === chave(dia);
            return <button key={chave(x)} type="button" aria-pressed={on} aria-label={`${DIAS[x.getDay()]}, ${x.getDate()} de ${MESES[x.getMonth()]}`} className={`${s.dia} ${on ? s.diaOn : ""}`} onClick={() => { setDia(x); if (m !== null && !livre(x, m)) setM(null); }}><span>{chave(x) === chave(agora) ? "Hoje" : DIAS[x.getDay()]}</span><b>{x.getDate()}</b><span>{MESES[x.getMonth()]}</span></button>;
          })}
        </div>
        {cfg.aviso?.trim() && <p className={s.apoio} style={{ marginTop: 10 }}>{cfg.aviso.trim()}</p>}
      </div>

      {dia && turnos.map((t) => (
        <div key={t.nome}>
          <h2 className={s.h2} style={{ marginBottom: 12 }}>{t.nome}</h2>
          <div className={s.horas}>{t.horas.map((h) => <button key={h} type="button" aria-pressed={m === h} disabled={!livre(dia, h)} className={`${s.hora} ${m === h ? s.roxo : ""}`} onClick={() => setM(h)}>{hora(h)}</button>)}</div>
        </div>
      ))}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 className={s.h2}>Em nome de quem?</h2>
        <label className={s.campo}><span>Nome</span><input ref={contato} value={nome} onChange={(e) => { setNome(e.target.value); setErro(null); }} autoComplete="name" /></label>
        <label className={s.campo}><span>WhatsApp (opcional)</span><input value={tel} onChange={(e) => setTel(mascaraTel(e.target.value))} inputMode="tel" autoComplete="tel-national" placeholder="(11) 90000-0000" /></label>
        {erro && <p className={s.erro} role="alert">{erro}</p>}
      </div>

      <div className={s.barra}><span className={s.barraTexto}>{gente}<b>{m === null ? "Escolha o horário" : `${quando}, ${hora(m)}`}</b></span><button type="button" className={s.botaoEscuro} disabled={m === null} onClick={reservar}>Reservar</button></div>
    </div>
  );
}

/* ---------- retorno ---------- */
function Check() {
  return <span className={s.check}><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5.5 12.5l4.3 4.3 8.7-9.3" /></svg></span>;
}
/** Página de teste: os fluxos param aqui, sem gravar reserva, voucher ou gift de verdade. */
function Teste() {
  return <p style={{ margin: 0, fontSize: 13, color: "var(--suave)" }}>Teste de design: nada foi enviado.</p>;
}
