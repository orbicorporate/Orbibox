"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { nomeFeriado } from "@/lib/feriados";
import { GIFT_THEMES, type GiftTheme } from "@/lib/giftThemes";
import { LogoRedonda } from "@/components/ui/LogoRedonda";
import { AbrirEditor } from "@/components/mobile/EditarNoLugar";
import { createClient } from "@/lib/supabase/client";
import { abrirItem } from "./acoes";
import { Lapis } from "./edicao";
import { abrir, CardFoto, CardProduto, Check, contar, contatoSalvo, guardar, guardarContato, Ic, Img, ir, LinhaItem, mascaraTel, reais, soltarCategoria, useAjustes, voltar, zap, type Dados } from "./base";
import s from "./vitrine.module.css";

/** Topo das telas que não estão no menu: só o voltar. */
function Topo() {
  return <button type="button" className={s.redondo} aria-label="Voltar" onClick={voltar}><Ic n="voltar" /></button>;
}

/* ---------- cardápio e catálogo: mesma tela, categorias em cima ---------- */
type Cartao = { id: string; nome: string; texto: string | null; sub: string | null; foto: string | null; sobre: boolean; abrir: () => void };
type Secao = { id: string; nome: string; cartoes: Cartao[] };

/** Trilho de categorias que acompanha a rolagem, e as seções embaixo. `ir`: categoria para onde rolar ao chegar. */
function Secoes({ secoes, linhas, chegarEm, aoChegar }: { secoes: Secao[]; /** Item sem foto sempre vira linha tocável. */ linhas?: boolean; chegarEm?: string | null; aoChegar?: () => void }) {
  const [ativa, setAtiva] = useState(secoes[0]?.id);
  const trilho = useRef<HTMLDivElement>(null);
  const travado = useRef(false);

  // A categoria marcada acompanha a rolagem da página.
  useEffect(() => {
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      if (travado.current) return;
      const l = Array.from(document.querySelectorAll<HTMLElement>("[data-secao]"));
      const atual = l.filter((el) => el.getBoundingClientRect().top <= 140).pop() ?? l[0];
      if (atual?.dataset.secao) setAtiva(atual.dataset.secao);
    };
    const rolou = () => { if (!quadro) quadro = requestAnimationFrame(medir); };
    window.addEventListener("scroll", rolou, { passive: true });
    return () => { window.removeEventListener("scroll", rolou); cancelAnimationFrame(quadro); };
  }, []);
  useEffect(() => {
    const t = trilho.current, b = t?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (t && b) t.scrollTo({ left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2 });
  }, [ativa]);

  const escolher = useCallback((id: string) => {
    travado.current = true;
    setTimeout(() => { travado.current = false; }, 400);
    setAtiva(id);
    const el = Array.from(document.querySelectorAll<HTMLElement>("[data-secao]")).find((x) => x.dataset.secao === id);
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 88);
  }, []);
  useEffect(() => {
    if (!chegarEm) return;
    const alvo = secoes.find((x) => x.nome === chegarEm);
    // Espera a tela assentar antes de rolar.
    const q = requestAnimationFrame(() => { if (alvo) escolher(alvo.id); aoChegar?.(); });
    return () => cancelAnimationFrame(q);
  }, [chegarEm, secoes, escolher, aoChegar]);

  return (
    <>
      {secoes.length > 1 && <div className={s.trilho}>
        <div className={s.pilulas} ref={trilho} style={{ position: "relative" }}>
          {secoes.map((x) => <button key={x.id} type="button" aria-pressed={ativa === x.id} className={`${s.pilula} ${ativa === x.id ? s.pilulaOn : ""}`} onClick={() => escolher(x.id)}>{x.nome || "Destaques"}</button>)}
        </div>
      </div>}
      {secoes.map((x) => {
        const com = x.cartoes.filter((p) => p.foto), sem = x.cartoes.filter((p) => !p.foto);
        const soNomes = !linhas && sem.every((p) => !p.texto && !p.sub);
        const largo = (n: number) => com[0].sobre && com.length % 2 === 1 && n === 0;
        return (
          <section key={x.id} data-secao={x.id} style={{ marginBottom: 12 }}>
            {(secoes.length > 1 || x.nome) && <div className={s.linhaTitulo} style={{ marginBottom: 10 }}><h2 className={s.h2}>{x.nome || "Destaques"}</h2><span style={{ fontSize: 14, color: "var(--suave)" }}>{x.cartoes.length}</span></div>}
            <div className={s.grade}>
              {com.map((p, n) => p.sobre ? <CardFoto key={p.id} nome={p.nome} sub={p.sub} foto={p.foto} alto={largo(n) ? 220 : 176} largo={largo(n)} onClick={p.abrir} /> : <CardProduto key={p.id} nome={p.nome} sub={p.sub} foto={p.foto} onClick={p.abrir} />)}
              {!soNomes && sem.map((p) => <LinhaItem key={p.id} nome={p.nome} texto={p.texto} sub={p.sub} onClick={p.abrir} />)}
            </div>
            {sem.length > 0 && soNomes && <p className={s.apoio} style={{ marginTop: com.length ? 12 : 0, fontSize: 15 }}>{com.length ? "Também tem " : ""}{sem.map((p) => p.nome).join(", ")}.</p>}
          </section>
        );
      })}
    </>
  );
}
export function Cardapio({ d }: { d: Dados }) {
  useEffect(() => { contar("cardapio"); }, []);
  const secoes = useMemo(() => d.secoes.map((x): Secao => ({ id: x.id, nome: x.nome, cartoes: x.pratos.map((p) => ({ id: p.id, nome: p.nome, texto: p.descricao, sub: p.preco != null ? reais(p.preco) : null, foto: p.foto, sobre: true, abrir: () => abrir("prato", p.id) })) })), [d.secoes]);
  return (
    <div className={s.tela}>
      <div className={s.linhaTitulo}><h1 className={s.h1}>Nosso <b>cardápio</b></h1><Lapis rotulo="Editar o cardápio" painel="/admin/cardapio" /></div>
      {d.pdfs.map((p) => <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" className={s.pilula} style={{ alignSelf: "flex-start", maxWidth: "100%" }} onClick={() => contar("link", { targetUrl: p.url })}><Ic n="baixar" t={19} /><span className={s.ordemNome}>{p.nome}</span></a>)}
      <Secoes secoes={secoes} />
    </div>
  );
}
function NovoItem() {
  const { editando } = useAjustes();
  return editando ? <AbrirEditor href="/admin/vitrine" rotulo="Catálogo" className={s.botaoEscuro}><Ic n="mais" t={18} />Adicionar e organizar itens</AbrirEditor> : null;
}
export function Catalogo({ d, categoria }: { d: Dados; categoria: string | null }) {
  const secoes = useMemo(() => d.catalogo.map((g, n): Secao => ({ id: `c${n}`, nome: g.nome, cartoes: g.ids.flatMap((id) => {
    const i = d.itens.find((x) => x.id === id);
    return i ? [{ id, nome: i.titulo, texto: i.descricao, sub: i.precoTexto ?? null, foto: i.fotos[0] ?? null, sobre: d.nomeNaFoto, abrir: () => abrirItem(i) }] : [];
  }) })), [d]);
  const titulo = (d.tituloCatalogo ?? d.nomeCatalogo).split(" ");
  return (
    <div className={s.tela}>
      <div className={s.linhaTitulo}><h1 className={s.h1}>{titulo.slice(0, -1).join(" ")} <b>{titulo.at(-1)}</b></h1><Lapis rotulo="Editar o título do catálogo" onClick={() => abrir("titulocat")} /></div>
      <NovoItem />
      {d.textoCatalogo && <p className={s.apoio} style={{ fontSize: 15 }}>{d.textoCatalogo}</p>}
      <Secoes linhas secoes={secoes} chegarEm={categoria} aoChegar={soltarCategoria} />
    </div>
  );
}

/* ---------- presente ---------- */
export function Presente({ d, gift }: { d: Dados; gift: NonNullable<Dados["gift"]> }) {
  const opcoes = gift.valores.length ? gift.valores : Array.from(new Set([1, 1.5, 2].map((m) => Math.ceil((gift.minimo * m) / 10) * 10)));
  const [valor, setValor] = useState<number | null>(opcoes[Math.min(1, opcoes.length - 1)]);
  const [outro, setOutro] = useState("");
  const [para, setPara] = useState("");
  const [de, setDe] = useState(() => contatoSalvo(d.id).nome);
  const [foto, setFoto] = useState<string | null>(gift.fotos[0] ?? null);
  const [cor, setCor] = useState<GiftTheme>("preto");
  const [recado, setRecado] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const [codigo, setCodigo] = useState<string | null>(null);
  const total = valor ?? (Number(outro) || 0);

  const cartao = (
    <div className={s.gift} style={foto ? undefined : { background: GIFT_THEMES[cor].swatch }}>
      {foto && <Img src={foto} alt="" sizes="440px" prioridade />}
      <div style={{ top: 20, display: "flex", alignItems: "center", gap: 10 }}>{d.logo && <LogoRedonda src={d.logo} className={s.logo40} />}<span style={{ fontSize: 15, fontWeight: 700 }}>{d.nome}</span></div>
      <div style={{ bottom: 18, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, lineHeight: 1.2 }}>
        <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 13 }}>{para.trim() ? "Para" : "Gift card"}</span><span style={{ display: "block", fontSize: 18, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{para.trim() || "Para você"}</span></span>
        <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-.02em", whiteSpace: "nowrap" }}>{reais(total)}</span>
      </div>
    </div>
  );

  async function criar() {
    if (indo) return;
    if (total < gift.minimo) return setErro(`O valor mínimo é ${reais(gift.minimo)}.`);
    setErro(null); setIndo(true);
    try {
      const { data } = await createClient().rpc("create_gift_card_v3", { p_business_id: d.id, p_value_cents: Math.round(total * 100), p_from: de.trim(), p_to: para.trim(), p_message: recado.trim(), p_whatsapp: "", p_theme: (foto ? null : cor) as string, p_foto: foto ?? "" });
      const r = (data ?? {}) as { ok?: boolean; code?: string };
      if (!r.ok || !r.code) { setErro("Não consegui criar agora. Tente de novo."); return; }
      // Este aparelho é de quem comprou: a página do gift mostra o compartilhar, e não a tela de quem recebe.
      guardar(`orbi_gift_comprador_${r.code}`, 1);
      setCodigo(r.code); window.scrollTo(0, 0);
    } catch { setErro("Sem conexão agora. Tente de novo."); } finally { setIndo(false); }
  }

  if (codigo) {
    // O link do cartão vem primeiro: é ele que vira a prévia no WhatsApp.
    const texto = `Olá! Criei um gift card de ${d.nome} e quero pagar.\n\n${window.location.origin}/gift/${codigo}\n\nValor: ${reais(total)}\n${para.trim() ? `Para: ${para.trim()}\n` : ""}${de.trim() ? `De: ${de.trim()}\n` : ""}\nComo posso pagar?`;
    return (
      <div className={s.tela}><div className={s.feito}>
        <Check />
        <h1 className={s.h1}>Presente <b>criado</b></h1>
        {cartao}
        <ol className={s.passos}><li>Combine o pagamento no WhatsApp</li><li>{d.nome} libera o cartão</li><li>Você envia o link para {para.trim() || "quem vai ganhar"}</li></ol>
        <a className={s.botaoGrande} style={{ flex: "none" }} href={zap(d, texto)} target="_blank" rel="noopener noreferrer" onClick={() => contar("whatsapp")}><Ic n="whats" t={20} />Combinar o pagamento</a>
        <a className={s.link} style={{ alignSelf: "center" }} href={`/gift/${codigo}`}>Ver o cartão</a>
      </div></div>
    );
  }

  return (
    <div className={`${s.tela} ${s.comBarra}`}>
      <Topo />
      <div className={s.linhaTitulo}><h1 className={s.h1}>{d.reserva ? <>Presenteie com um <b>grande jantar</b></> : <>Presenteie quem você <b>gosta</b></>}</h1><Lapis rotulo="Editar o gift card" painel="/admin/gift" /></div>
      {cartao}
      <div className={s.cores} role="radiogroup" aria-label="Arte do cartão">
        {gift.fotos.map((f, n) => <button key={f} type="button" role="radio" aria-checked={foto === f} aria-label={`Foto ${n + 1}`} className={`${s.cor} ${foto === f ? s.corOn : ""}`} onClick={() => setFoto(f)}><span className={s.corFoto}><Img src={f} alt="" sizes="44px" /></span></button>)}
        {(Object.keys(GIFT_THEMES) as GiftTheme[]).map((k) => <button key={k} type="button" role="radio" aria-checked={!foto && cor === k} aria-label={GIFT_THEMES[k].label} className={`${s.cor} ${!foto && cor === k ? s.corOn : ""}`} style={{ background: GIFT_THEMES[k].swatch }} onClick={() => { setFoto(null); setCor(k); }} />)}
      </div>
      <div>
        <h2 className={s.h2} style={{ marginBottom: 12 }}>Valor</h2>
        <div className={s.valores} role="group" aria-label="Valor">
          {opcoes.map((o) => <button key={o} type="button" aria-pressed={valor === o} className={`${s.pilula} ${valor === o ? s.pilulaOn : ""}`} onClick={() => { setValor(o); setErro(null); }}>{reais(o)}</button>)}
          {gift.livre && <button type="button" aria-pressed={valor === null} className={`${s.pilula} ${valor === null ? s.pilulaOn : ""}`} onClick={() => setValor(null)}>Outro</button>}
        </div>
        {valor === null && <label className={s.campo} style={{ marginTop: 12 }}><span>A partir de {reais(gift.minimo)}</span><input autoFocus inputMode="numeric" value={outro} onChange={(e) => { setOutro(e.target.value.replace(/\D/g, "").slice(0, 5)); setErro(null); }} placeholder="R$" /></label>}
        {erro && <p className={s.erro} role="alert" style={{ marginTop: 10 }}>{erro}</p>}
      </div>
      <div className={s.grade}>
        <label className={s.campo}><span>Para</span><input value={para} onChange={(e) => setPara(e.target.value.slice(0, 40))} autoComplete="off" /></label>
        <label className={s.campo}><span>De</span><input value={de} onChange={(e) => setDe(e.target.value.slice(0, 40))} autoComplete="given-name" /></label>
      </div>
      <label className={s.campo}><span>Recado (opcional)</span><textarea rows={3} value={recado} onChange={(e) => setRecado(e.target.value.slice(0, 200))} /></label>
      <div className={s.barra}><span className={s.barraTexto}>Gift card<b>{reais(total)}</b></span><button type="button" className={`${s.botaoEscuro}`} disabled={indo} onClick={criar}>{indo ? "Criando..." : "Criar presente"}</button></div>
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

export function Reservar({ d, cfg, motivo, tirarMotivo }: { d: Dados; cfg: NonNullable<Dados["reserva"]>; motivo: string | null; tirarMotivo: () => void }) {
  const [agora] = useState(agoraBR);
  const horas = useMemo(() => { const o: number[] = []; for (let m = min(cfg.abre); m <= min(cfg.fecha); m += cfg.intervalo_min) o.push(m); return o; }, [cfg]);
  const [ocupacao, setOcupacao] = useState<{ dia: string; por: Record<string, number> }>({ dia: "", por: {} });
  const [pessoas, setPessoas] = useState(2);
  const cabe = (x: Date, m: number) => cfg.capacidade == null || ocupacao.dia !== chave(x) || (ocupacao.por[`${p2(Math.floor(m / 60))}:${p2(m % 60)}`] ?? 0) + pessoas <= cfg.capacidade;
  const livre = (x: Date, m: number) => cabe(x, m) && new Date(x.getFullYear(), x.getMonth(), x.getDate(), 0, m).getTime() >= agora.getTime() + cfg.antecedencia_min * 60000;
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
  const [escolhido, setM] = useState<number | null>(null);
  // Horário que lotou (ou não cabe mais o grupo) deixa de valer sozinho.
  const m = escolhido !== null && dia && livre(dia, escolhido) ? escolhido : null;
  const [nome, setNome] = useState(() => contatoSalvo(d.id).nome);
  const [tel, setTel] = useState(() => contatoSalvo(d.id).tel);
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [indo, setIndo] = useState(false);
  const contato = useRef<HTMLInputElement>(null);
  useEffect(() => { contar("reserva_botao"); }, []);
  const diaChave = dia ? chave(dia) : "";
  useEffect(() => {
    if (!diaChave || cfg.capacidade == null) return;
    let vivo = true;
    void createClient().rpc("reserva_ocupacao", { p_business: d.id, p_data: diaChave }).then(({ data }) => { if (vivo) setOcupacao({ dia: diaChave, por: (data as Record<string, number> | null) ?? {} }); });
    return () => { vivo = false; };
  }, [diaChave, cfg.capacidade, d.id]);

  const turnos = [{ nome: "Almoço", horas: horas.filter((h) => h < 17 * 60) }, { nome: "Jantar", horas: horas.filter((h) => h >= 17 * 60) }].filter((t) => t.horas.length);
  const quando = dia ? `${DIAS[dia.getDay()]}, ${dia.getDate()} ${MESES[dia.getMonth()]}` : "";
  const gente = `${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}`;

  const pedido = [motivo, obs.trim()].filter(Boolean).join(". ");
  const texto = m === null ? "" : [`Olá! Gostaria de reservar uma mesa em ${d.nome}.`, "", `Nome: ${nome.trim()}`, `Dia: ${quando}`, `Horário: ${hora(m)}`, `Pessoas: ${pessoas}`, ...(pedido ? [`Obs: ${pedido}`] : [])].join("\n");
  async function reservar() {
    if (m === null || !dia || indo) return;
    if (!nome.trim()) { setErro("Diga seu nome para a reserva."); contato.current?.focus(); return; }
    const n = tel.replace(/\D/g, "");
    if (n && n.length < 10) return setErro("Digite o WhatsApp com DDD ou deixe em branco.");
    setErro(null); setIndo(true);
    try {
      const { data, error } = await createClient().rpc("criar_reserva", { p_business: d.id, p_nome: nome.trim(), p_whatsapp: n, p_data: chave(dia), p_hora: `${p2(Math.floor(m / 60))}:${p2(m % 60)}`, p_pessoas: pessoas, p_obs: pedido });
      const r = (data ?? {}) as { ok?: boolean; motivo?: string };
      if (error || !r.ok) {
        const porque: Record<string, string> = { lotado: "Esse horário acabou de lotar. Escolha outro.", antecedencia: "Esse horário já não aceita reserva. Escolha outro.", dia: "Não atendemos nesse dia.", hora: "Horário fora do atendimento.", pessoas: "Para esse número de pessoas, fale com a gente no WhatsApp." };
        setErro(porque[r.motivo ?? ""] ?? "Não consegui reservar agora. Tente de novo.");
        return;
      }
      contar("reserva");
      guardarContato(d.id, nome, tel);
      setFeito(true); window.scrollTo(0, 0);
      if (d.whatsapp) window.open(zap(d, texto), "_blank", "noopener");
    } catch { setErro("Sem conexão agora. Tente de novo."); } finally { setIndo(false); }
  }

  if (feito && m !== null) return (
    <div className={s.tela}><div className={s.feito}>
      <Check />
      <h1 className={s.h1}>Pedido <b>enviado</b></h1>
      <div className={s.card} style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", justifyContent: "space-between", padding: "20px 22px", lineHeight: 1.3 }}>
        {[["Dia", quando], ["Horário", hora(m)], ["Mesa", gente]].map(([a, b]) => <span key={a}><span style={{ display: "block", fontSize: 13, color: "var(--suave)" }}>{a}</span><span style={{ fontSize: 16, fontWeight: 700 }}>{b}</span></span>)}
      </div>
      {(motivo || obs.trim()) && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{[motivo, obs.trim()].filter(Boolean).join(". ")}</p>}
      <p className={s.apoio}>{d.nome} vai confirmar a sua reserva{tel ? " no seu WhatsApp" : ""}.</p>
      {d.whatsapp && <a className={s.botaoGrande} style={{ flex: "none" }} href={zap(d, texto)} target="_blank" rel="noopener noreferrer" onClick={() => contar("whatsapp")}><Ic n="whats" t={20} />Avisar no WhatsApp</a>}
      <div style={{ display: "flex", gap: 10 }}>
        {d.enderecos.length > 0 && <button type="button" className={s.pilula} style={{ minHeight: 56, borderRadius: 28 }} onClick={() => abrir("rota")}><Ic n="mapa" t={20} />Rota</button>}
        <button type="button" className={d.whatsapp ? s.pilula : s.botaoEscuro} style={{ flex: 1, justifyContent: "center", minHeight: 56, borderRadius: 28 }} onClick={() => ir("")}>Voltar ao início</button>
      </div>
    </div></div>
  );

  return (
    <div className={`${s.tela} ${s.comBarra}`}>
      <Topo />
      <h1 className={s.h1}>Sua <b>mesa</b> está esperando</h1>
      {motivo && <button type="button" className={s.pilula} style={{ alignSelf: "flex-start" }} aria-label={`Tirar ${motivo} da reserva`} onClick={tirarMotivo}>{motivo}<Ic n="fechar" t={16} /></button>}

      <div className={s.card} style={{ display: "flex", alignItems: "center", padding: "12px 12px 12px 22px" }}>
        <span style={{ flex: 1, fontSize: 16, fontWeight: 700 }} aria-live="polite">{gente}</span>
        <button type="button" className={s.redondo} style={{ background: "#f0f0f0", justifyContent: "center" }} aria-label="Menos uma pessoa" disabled={pessoas <= 1} onClick={() => setPessoas((n) => Math.max(1, n - 1))}><Ic n="menos" /></button>
        <button type="button" className={s.redondo} style={{ background: "#f0f0f0", justifyContent: "center", marginLeft: 8 }} aria-label="Mais uma pessoa" disabled={pessoas >= cfg.max_pessoas} onClick={() => setPessoas((n) => Math.min(cfg.max_pessoas, n + 1))}><Ic n="mais" /></button>
      </div>
      {pessoas >= cfg.max_pessoas && d.whatsapp && <a className={s.link} style={{ margin: "-14px 0 -12px 22px" }} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}. Quero uma mesa para mais de ${cfg.max_pessoas} pessoas.`)} target="_blank" rel="noopener noreferrer">Grupo maior? Fale no WhatsApp</a>}

      <div>
        <h2 className={s.h2} style={{ marginBottom: 12 }}>Dia</h2>
        {dias.length === 0 && <p className={s.apoio}>Sem datas abertas no momento.</p>}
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
        <label className={s.campo}><span>Algum pedido? (opcional)</span><textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value.slice(0, 200))} placeholder="Aniversário, cadeirinha..." /></label>
        {erro && <p className={s.erro} role="alert">{erro}</p>}
      </div>

      <div className={s.barra}><span className={s.barraTexto}>{gente}<b>{m === null ? "Escolha o horário" : `${quando}, ${hora(m)}`}</b></span><button type="button" className={s.botaoEscuro} disabled={m === null || indo} onClick={reservar}>{indo ? "Enviando..." : "Reservar"}</button></div>
    </div>
  );
}

