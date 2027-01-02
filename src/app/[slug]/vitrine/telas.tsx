"use client";

import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AbrirEditor } from "@/components/mobile/EditarNoLugar";
import { VoucherQRCode } from "@/components/mobile/VoucherQRCode";
import { VoucherShareButton } from "@/components/mobile/VoucherShareButton";
import { enviarAvaliacao, type Eu, type Resumo } from "@/lib/clube";
import { alternarCurtida, chaveCurtida, useCurtidas } from "@/lib/clube-curtidas";
import { consultaMapa } from "@/lib/enderecoMapa";
import { marcarInteresse } from "@/lib/interesse";
import { precoDoItem } from "@/lib/lista";
import { createClient } from "@/lib/supabase/client";
import type { ClickKind } from "@/lib/track";
import { acoesDe, BotaoAcao, useTags } from "./acoes";
import { abrir, Brilho, CardFoto, Check, contar, contatoSalvo, fecharFolha, Folha, guardar, guardarContato, Ic, IcAcao, Img, ir, lembrarRolagem, LinhaItem, mascaraTel, reais, sessaoAtual, telOk, trocar, useGuardado, Video, zap, type Dados, type Item, type NomeIcone, type Voucher } from "./base";
import { linkZapItem } from "./conversa";
import { Lapis } from "./edicao";
import s from "./vitrine.module.css";

/* ---------- fãs e avaliações: quem é a pessoa e os números de agora ---------- */
export type Clube = { eu: Eu | null; resumo: Resumo | null; dono: boolean };
export const ClubeCtx = createContext<Clube>({ eu: null, resumo: null, dono: false });
/** Abre as folhas de fã, login e avaliação, que são as mesmas do resto do Orbibox. */
export const pedirClube = (o: string) => window.dispatchEvent(new CustomEvent("clube:abrir", { detail: o }));

export function Linha({ icone, titulo, sub, onClick }: { icone: NomeIcone; titulo: string; sub?: string; onClick: () => void }) {
  return (
    <button type="button" className={`${s.card} ${s.toque} ${s.linha}`} onClick={onClick}>
      <span className={s.icCinza}><Ic n={icone} /></span>
      <span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{titulo}</span>{sub && <span style={{ fontSize: 14, color: "var(--suave)" }}>{sub}</span>}</span>
      <Ic n="avancar" />
    </button>
  );
}
function Destino({ href, nome, sub, icone, clique }: { href: string; nome: string; sub?: string; icone: NomeIcone; clique: ClickKind }) {
  return <a className={`${s.card} ${s.toque} ${s.linha}`} href={href} target="_blank" rel="noopener noreferrer" onClick={() => contar(clique, { targetUrl: href })}><span className={s.icCinza}><Ic n={icone} /></span><span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{nome}</span>{sub && <span style={{ fontSize: 14, color: "var(--suave)" }}>{sub}</span>}</span><Ic n="avancar" /></a>;
}
/** O telefone precisa do navigator; sem ele, copia o link. */
export function useCompartilhar() {
  const [copiado, setCopiado] = useState(false);
  async function compartilhar(titulo: string, caminho: string) {
    const url = `${window.location.origin}${caminho}`;
    try {
      if (navigator.share) await navigator.share({ title: titulo, url });
      else { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 1800); }
    } catch { /* a pessoa fechou o compartilhar */ }
  }
  return { copiado, compartilhar };
}

/* ---------- item ---------- */
const ehOrcamento = (t: string) => /evento|pacote|or[cç]amento/i.test(t);
export function FolhaItem({ d, item, pai, prato, reservar }: { d: Dados; item: Item; prato: boolean; pai?: Item; reservar: (motivo: string | null) => void }) {
  const [foto, setFoto] = useState(0);
  const { copiado, compartilhar } = useCompartilhar();
  const { dono } = useContext(ClubeCtx);
  const curtidas = useCurtidas(d.id);
  const doCatalogo = !prato && !pai;
  const curtiu = curtidas.curtidos.has(chaveCurtida("item", item.id));
  const outros = doCatalogo ? [...d.itens.filter((i) => i.id !== item.id && i.categoria === item.categoria), ...d.itens.filter((i) => i.id !== item.id && i.categoria !== item.categoria)].filter((i) => i.fotos[0] && !i.externo).slice(0, 5) : [];
  const orcamento = ehOrcamento(pai?.titulo ?? item.titulo);
  // A reserva só leva um motivo quando é uma data especial com preço (Ano Novo), não um prato do dia a dia.
  const base = pai ?? item;
  const motivo = (prato && !pai) || base.preco == null ? null : base.titulo;
  const comFoto = item.lista?.itens.filter((x) => x.fotos[0]) ?? [];
  const semFoto = item.lista?.itens.filter((x) => !x.fotos[0]) ?? [];
  const sub = pai?.lista?.itens.find((x) => x.id === item.id);
  const idMedido = pai?.id ?? (doCatalogo ? item.id : undefined);

  useEffect(() => {
    contar(pai ? "lista_item" : doCatalogo ? "produto" : "cardapio", idMedido ? { contentItemId: idMedido } : {});
    marcarInteresse();
  }, [idMedido, pai, doCatalogo]);

  function curtir() {
    if (!curtidas.logado || !curtidas.ehFa) { window.dispatchEvent(new CustomEvent("clube:pedir-fa", { detail: { titulo: item.titulo, alvo: "item", id: item.id } })); return; }
    void alternarCurtida(d.id, "item", item.id);
  }
  const perguntaIa = item.gancho ?? `Me conta mais sobre ${item.titulo}`;

  // O botão principal: reserva no restaurante, orçamento em evento, site do produto, delivery ou WhatsApp.
  let principal: ReactNode = null;
  const externo = (href: string, texto: string, clique: ClickKind, icone?: NomeIcone) => <a className={s.botaoGrande} href={href} target="_blank" rel="noopener noreferrer" onClick={() => contar(clique, { targetUrl: href, ...(idMedido ? { contentItemId: idMedido } : {}) })}>{icone && <Ic n={icone} t={20} />}{texto}</a>;
  const naReserva = !!d.reserva && !orcamento;
  if (sub?.esgotado) principal = <button type="button" disabled className={s.botaoGrande}>Esgotado por enquanto</button>;
  else if (sub && pai?.lista?.destino === "link" && sub.link) principal = externo(sub.link, "Ver este item", "cta");
  else if (sub && pai?.lista?.destino === "delivery" && d.delivery.length) principal = d.delivery.length === 1 ? externo(d.delivery[0].url, "Pedir no delivery", `delivery_${d.delivery[0].id}`, "moto") : <button type="button" className={s.botaoGrande} onClick={() => abrir("delivery")}><Ic n="moto" t={20} />Pedir no delivery</button>;
  else if (naReserva) principal = <button type="button" className={s.botaoGrande} onClick={() => reservar(motivo)}>Reservar mesa</button>;
  else if (orcamento && d.whatsapp) principal = externo(linkZapItem(d, item.titulo), "Pedir orçamento", "whatsapp", "whats");
  else if (item.site) principal = externo(item.site, /wa\.me|wa\.link|whatsapp/i.test(item.site) ? "Falar no WhatsApp" : "Ver no site", "cta");
  else if (d.whatsapp) principal = externo(linkZapItem(d, item.titulo), d.mesa ? "Perguntar" : "Falar sobre este item", "whatsapp", "whats");

  const siteDeLado = item.site && (naReserva || (orcamento && d.whatsapp)) ? item.site : null;

  return (
    <Folha rotulo={item.titulo} memoria={item.id}>
      {item.fotos.length > 0 && (
        <div style={{ position: "relative" }}>
          <div className={s.galeria} onScroll={(e) => setFoto(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
            {item.fotos.map((f, n) => <span key={f} className={s.foto} style={{ height: "min(420px, 50dvh)" }}><Img src={f} alt={n === 0 ? item.titulo : `${item.titulo}, foto ${n + 1}`} sizes="440px" prioridade={n === 0} /></span>)}
          </div>
          {item.fotos.length > 1 && <span className={s.etiqueta} style={{ top: "auto", bottom: 14 }}>{Math.min(foto + 1, item.fotos.length)} de {item.fotos.length}</span>}
        </div>
      )}
      <div className={s.painelCorpo} style={item.fotos.length ? undefined : { paddingTop: 76 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className={s.tituloFolha} style={{ paddingTop: 6 }}>{item.titulo}</h2>
            {(pai?.titulo || item.categoria) && <p className={s.apoio} style={{ marginTop: 4 }}>{pai?.titulo ?? item.categoria}</p>}
            {item.precoTexto && <p style={{ margin: "8px 0 0", fontSize: 20, fontWeight: 600 }}>{item.precoTexto}</p>}
          </div>
          {doCatalogo && dono && <AbrirEditor href={`/admin/vitrine/pagina/${item.id}`} rotulo={`Editar ${item.titulo}`} className={s.redondo}><Ic n="lapis" /></AbrirEditor>}
          {doCatalogo && !dono && <button type="button" className={s.redondo} aria-pressed={curtiu} aria-label={curtiu ? "Descurtir" : "Curtir"} style={{ color: curtiu ? "#c4202f" : undefined }} onClick={curtir}><Ic n="coracao" cheio={curtiu} /></button>}
          <button type="button" className={s.redondo} aria-label={copiado ? "Link copiado" : "Compartilhar"} onClick={() => compartilhar(`${item.titulo} · ${d.nome}`, idMedido ? `/${d.slug}/p/${idMedido}` : `/${d.slug}?cardapio=1`)}><Ic n={copiado ? "certo" : "compartilhar"} /></button>
        </div>
        {item.descricao && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: "#3f3f3f", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{item.descricao}</p>}
        {!!item.destaques?.length && <ul className={s.destaques}>{item.destaques.map((x) => <li key={x}><Ic n="certo" t={18} />{x}</li>)}</ul>}
        {item.videos?.map((v) => <Video key={v} url={v} titulo={item.titulo} />)}
        {siteDeLado && <a className={s.pilula} style={{ alignSelf: "flex-start" }} href={siteDeLado} target="_blank" rel="noopener noreferrer" onClick={() => contar("cta", { targetUrl: siteDeLado, ...(idMedido ? { contentItemId: idMedido } : {}) })}><Ic n="site" t={20} />Ver no site</a>}
        {item.anexos?.map((a) => <a key={a.url} className={s.pilula} style={{ alignSelf: "flex-start", maxWidth: "100%" }} href={a.url} target="_blank" rel="noopener noreferrer" onClick={() => contar("link", { targetUrl: a.url, ...(idMedido ? { contentItemId: idMedido } : {}) })}><Ic n="arquivo" t={20} /><span className={s.ordemNome}>{a.nome}</span></a>)}
        {item.lista && (
          <section aria-label={item.lista.titulo}>
            <div className={s.linhaTitulo} style={{ marginBottom: 10 }}><h3 className={s.h2}>{item.lista.titulo}</h3><span style={{ fontSize: 14, color: "var(--suave)" }}>{item.lista.itens.length}</span></div>
            <div className={s.grade}>
              {comFoto.map((x, n) => { const largo = comFoto.length % 2 === 1 && n === 0; return <CardFoto key={x.id} nome={x.nome} sub={x.esgotado ? "Esgotado" : precoDoItem(x.preco)} foto={x.fotos[0]} largo={largo} alto={largo ? 210 : 176} onClick={(e) => { lembrarRolagem(item.id, e.currentTarget); abrir("opcao", `${item.id}~${x.id}`); }} />; })}
              {semFoto.some((x) => x.descricao || x.link) && semFoto.map((x) => <LinhaItem key={x.id} nome={x.nome} texto={x.descricao} sub={x.esgotado ? "Esgotado" : precoDoItem(x.preco)} onClick={(e) => { lembrarRolagem(item.id, e.currentTarget); abrir("opcao", `${item.id}~${x.id}`); }} />)}
            </div>
            {semFoto.length > 0 && !semFoto.some((x) => x.descricao || x.link) && <p className={s.apoio} style={{ marginTop: comFoto.length ? 12 : 0, fontSize: 15 }}>{comFoto.length ? "Também tem " : ""}{semFoto.map((x) => x.preco != null ? `${x.nome} (${reais(x.preco)})` : x.nome).join(", ")}.</p>}
          </section>
        )}
        {outros.length > 0 && (
          <div>
            <h3 className={s.h3}>Veja também</h3>
            <div className={s.pilulas}>{outros.map((i) => <button key={i.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} onClick={() => trocar("item", i.id)}><span className={s.bolinha}><Img src={i.fotos[0]} alt="" sizes="40px" /></span>{i.titulo}</button>)}</div>
          </div>
        )}
      </div>
      {(principal || d.agente) && <div className={s.rodape}>
        {d.agente && (principal ? <button type="button" className={s.redondo} style={{ width: 56, height: 56 }} aria-label={`Perguntar para ${d.agente}`} onClick={() => abrir("orbi", perguntaIa)}><Brilho /></button> : <button type="button" className={s.botaoGrande} onClick={() => abrir("orbi", perguntaIa)}><Brilho />Perguntar para {d.agente}</button>)}
        {principal}
      </div>}
    </Folha>
  );
}

/* ---------- vouchers ---------- */
/** Vouchers pegos neste aparelho. A chave é a de sempre, para ninguém perder um código antigo. */
type Pego = { id?: string; code: string; title: string; expiresAt: string | null; claimedAt: string };
const SEM_VOUCHER: Pego[] = [];
const valido = (p: Pego, agora: number) => !p.expiresAt || new Date(p.expiresAt).getTime() > agora;
const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
const doVoucher = (v: Voucher) => (p: Pego) => p.id ? p.id === v.id : p.title === v.titulo;

export function Vouchers({ d }: { d: Dados }) {
  const pegos = useGuardado<Pego[]>(`orbi_meus_cupons_${d.id}`, SEM_VOUCHER);
  const [agora] = useState(() => Date.now());
  const soltos = pegos.filter((p) => valido(p, agora) && !d.vouchers.some((v) => doVoucher(v)(p)));
  return (
    <div className={s.tela}>
      <div className={s.linhaTitulo}><h1 className={s.h1}>Vouchers para <b>voltar sempre</b></h1><Lapis rotulo="Editar os vouchers" painel="/admin/vouchers" /></div>
      {d.vouchers.map((v) => {
        const meu = pegos.find((p) => doVoucher(v)(p) && valido(p, agora));
        const fim = !meu && v.restam === 0;
        return (
          <article key={v.id} className={s.bilhete}>
            {v.foto && <span className={s.foto} style={{ height: 210 }}><Img src={v.foto} alt="" sizes="440px" />{v.etiqueta && <span className={s.etiqueta}>{v.etiqueta}</span>}</span>}
            <div style={{ padding: "20px 22px 18px" }}>
              {!v.foto && v.etiqueta && <span className={s.selo}>{v.etiqueta}</span>}
              <h2 style={{ margin: 0, fontSize: 26, lineHeight: 1.18, fontWeight: 700, letterSpacing: "-.02em" }}>{v.titulo}</h2>
              {v.descricao && <p className={s.apoio} style={{ marginTop: 6 }}>{v.descricao}</p>}
              {v.janela && <p style={{ margin: "8px 0 0", fontSize: 14, fontWeight: 600 }}>{v.janela}</p>}
            </div>
            <div className={s.corte} />
            <div style={{ padding: "18px 22px 20px", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>
                {meu ? (meu.expiresAt ? `Seu até ${dataCurta(meu.expiresAt)}` : "Já é seu")
                  : fim ? "Esgotado"
                  : v.restam != null && v.total ? <><p style={{ margin: "0 0 8px" }}>{`Restam ${v.restam} de ${v.total}`}</p><div className={s.medidor}><i style={{ width: `${(v.restam / v.total) * 100}%` }} /></div></>
                  : v.soFas ? "Só para fãs" : "Pegue e use"}
              </div>
              <button type="button" disabled={fim} className={s.botaoEscuro} onClick={() => abrir("voucher", v.id)}><Ic n="oferta" t={20} />{meu ? "Usar" : "Pegar"}</button>
            </div>
          </article>
        );
      })}
      {soltos.length > 0 && <section style={{ display: "grid", gap: 10 }}><h2 className={s.h2}>Você já pegou</h2>{soltos.map((p) => <Linha key={p.code} icone="oferta" titulo={p.title} sub={p.expiresAt ? `Código ${p.code}, até ${dataCurta(p.expiresAt)}` : `Código ${p.code}`} onClick={() => abrir("meu", p.code)} />)}</section>}
      {d.fidelidade && (
        <button type="button" className={`${s.clube} ${s.toque}`} onClick={() => abrir("cartao")}>
          <Ic n="coroa" t={26} />
          <span style={{ lineHeight: 1.2 }}><span style={{ display: "block", fontSize: 26, fontWeight: 700, letterSpacing: "-.02em" }}>{d.fidelidade.nome}</span><span style={{ fontSize: 14, color: "#d0d0d0" }}>{d.fidelidade.usos ? `${d.fidelidade.usos} usos por mês` : "Ganhe pontos a cada visita"}</span></span>
        </button>
      )}
      {d.gift && <Linha icone="presente" titulo="Gift card" sub={`A partir de ${reais(d.gift.minimo)}`} onClick={() => ir("presente")} />}
      <Linha icone="sino" titulo="Receber novidades" sub="No seu WhatsApp" onClick={() => abrir("cadastro")} />
    </div>
  );
}

function CamposContato({ nome, setNome, tel, setTel, opcional }: { nome: string; setNome: (v: string) => void; tel: string; setTel: (v: string) => void; opcional?: boolean }) {
  return <>
    <label className={s.campo}><span>Seu nome</span><input value={nome} onChange={(e) => setNome(e.target.value.slice(0, 80))} autoComplete="given-name" /></label>
    <label className={s.campo}><span>WhatsApp{opcional ? " (opcional)" : ""}</span><input value={tel} onChange={(e) => setTel(mascaraTel(e.target.value))} inputMode="tel" autoComplete="tel-national" placeholder="(11) 90000-0000" /></label>
  </>;
}

export function FolhaMeuVoucher({ d, codigo, reservar }: { d: Dados; codigo: string; reservar: (motivo: string | null) => void }) {
  const p = useGuardado<Pego[]>(`orbi_meus_cupons_${d.id}`, SEM_VOUCHER).find((x) => x.code === codigo);
  if (!p) return null;
  const ate = p.expiresAt ? ` até ${dataCurta(p.expiresAt)}` : "";
  return (
    <Folha rotulo="Seu voucher">
      <div className={s.painelCorpo} style={{ paddingTop: 30, alignItems: "center", textAlign: "center" }}>
        <Check />
        <div><h2 className={s.tituloFolha}>{p.title}</h2><p className={s.apoio} style={{ marginTop: 6 }}>Mostre no atendimento{ate}. Vale uma vez.</p></div>
        <VoucherQRCode code={p.code} size={170} legenda={null} />
        <p style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: ".08em" }}>{p.code}</p>
        <VoucherShareButton title={p.title} code={p.code} message={`Mostre este código em ${d.nome}${ate}.`} className={s.pilula} />
        <p className={s.apoio}>Guarde no seu WhatsApp: em outro navegador o código não aparece de novo.</p>
      </div>
      <div className={s.rodape}>{d.reserva ? <button type="button" className={s.botaoGrande} onClick={() => reservar(`Voucher ${p.title}`)}>Reservar mesa</button> : <button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button>}</div>
    </Folha>
  );
}
export function FolhaVoucher({ d, v, reservar }: { d: Dados; v: Voucher; reservar: (motivo: string | null) => void }) {
  const chave = `orbi_meus_cupons_${d.id}`;
  const pegos = useGuardado<Pego[]>(chave, SEM_VOUCHER);
  const { eu } = useContext(ClubeCtx);
  const [agora] = useState(() => Date.now());
  const meu = pegos.find((p) => doVoucher(v)(p) && valido(p, agora));
  const [nome, setNome] = useState(() => contatoSalvo(d.id).nome);
  const [tel, setTel] = useState(() => contatoSalvo(d.id).tel);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const trancado = v.soFas && !eu?.ehFa;
  async function pegar(e: FormEvent) {
    e.preventDefault();
    if (indo) return;
    if (!nome.trim()) return setErro("Diga seu nome.");
    if (tel && !telOk(tel)) return setErro("Digite o WhatsApp com DDD ou deixe em branco.");
    setIndo(true); setErro(null);
    try {
      const r = await fetch("/api/vouchers/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ voucherId: v.id, name: nome.trim(), whatsapp: tel || null }) });
      const j = (await r.json()) as { error?: string; code?: string; title?: string; expires_at?: string | null };
      if (!r.ok || !j.code) { setErro(j.error ?? "Não foi possível pegar este voucher."); return; }
      contar("cupom");
      guardarContato(d.id, nome, tel);
      if (telOk(tel)) void createClient().rpc("upsert_lead", { p_business_id: d.id, p_whatsapp: tel, p_name: nome.trim(), p_source: "voucher", p_session_id: sessaoAtual() as string, p_interest: v.titulo }).then(({ error }) => { if (!error) guardar(`orbi_lead_${d.id}`, 1); });
      guardar(chave, [{ id: v.id, code: j.code, title: j.title ?? v.titulo, expiresAt: j.expires_at ?? null, claimedAt: new Date().toISOString() }, ...pegos.filter((p) => p.code !== j.code)].slice(0, 20));
    } catch { setErro("Sem conexão agora. Tente de novo."); } finally { setIndo(false); }
  }
  if (meu) return <FolhaMeuVoucher d={d} codigo={meu.code} reservar={reservar} />;
  return (
    <Folha rotulo={`Pegar voucher ${v.titulo}`}>
      {v.foto && <span className={s.foto} style={{ height: 200 }}><Img src={v.foto} alt="" sizes="440px" />{v.etiqueta && <span className={s.etiqueta}>{v.etiqueta}</span>}</span>}
      <form onSubmit={pegar}>
        <div className={s.painelCorpo} style={v.foto ? undefined : { paddingTop: 76 }}>
          <div><h2 className={s.tituloFolha}>{v.titulo}</h2><p className={s.apoio} style={{ marginTop: 6 }}>{v.restam === 0 ? "Esgotado." : trancado ? `Exclusivo para fãs de ${d.nome}. Vire fã, é grátis, e pegue o seu.` : v.descricao ?? (v.dias ? `Válido por ${v.dias} ${v.dias === 1 ? "dia" : "dias"} depois de pegar.` : `Use em ${d.nome}.`)}</p>{v.janela && <p style={{ margin: "8px 0 0", fontSize: 14, fontWeight: 600 }}>{v.janela}</p>}</div>
          {v.restam !== 0 && !trancado && <CamposContato nome={nome} setNome={setNome} tel={tel} setTel={setTel} opcional />}
          {erro && <p className={s.erro} role="alert">{erro}</p>}
        </div>
        <div className={s.rodape}>{trancado && v.restam !== 0 ? <button type="button" className={s.botaoGrande} onClick={() => pedirClube("fa")}><Ic n="coracao" t={20} />Virar fã</button> : <button type="submit" disabled={v.restam === 0 || indo} className={s.botaoGrande}>{indo ? "Pegando..." : "Pegar voucher"}</button>}</div>
      </form>
    </Folha>
  );
}

/** Fidelidade: o cartão é pessoal (link próprio). Quem já abriu o seu neste aparelho volta direto para ele. */
export function FolhaCartao({ d, f }: { d: Dados; f: NonNullable<Dados["fidelidade"]> }) {
  const cartao = useGuardado<string | null>(`orbi_cartao_${d.slug}`, null);
  return (
    <Folha rotulo={f.nome}>
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>{f.nome}</h2>
        <div className={s.clube}>
          <Ic n="coroa" t={26} />
          <span style={{ lineHeight: 1.2 }}>{f.usos ? <><span style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-.03em" }}>{f.usos}</span> <span style={{ fontSize: 15, color: "#d0d0d0" }}>{f.usos === 1 ? "uso por mês" : "usos por mês"}</span></> : <span style={{ fontSize: 24, fontWeight: 700 }}>Pontos a cada visita</span>}</span>
        </div>
        {f.regras && <p className={s.apoio} style={{ whiteSpace: "pre-line" }}>{f.regras}</p>}
        {f.premios.length > 0 && <div className={s.card}>{f.premios.map((x, n) => <p key={x.nome} style={{ margin: n ? "14px 0 0" : 0, display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 600 }}><span>{x.nome}</span><span style={{ color: "var(--suave)" }}>{x.pontos} pontos</span></p>)}</div>}
        {!cartao && <p className={s.apoio} style={{ fontSize: 15 }}>Peça o seu cartão para a equipe. O link chega no seu WhatsApp e fica guardado aqui.</p>}
      </div>
      <div className={s.rodape}>{cartao ? <a className={s.botaoGrande} href={`/${d.slug}/cartao/${encodeURIComponent(cartao)}`}>Abrir meu cartão</a>
        : d.whatsapp ? <a className={s.botaoGrande} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}. Quero o meu cartão do ${f.nome}.`)} target="_blank" rel="noopener noreferrer" onClick={() => contar("whatsapp")}><Ic n="whats" t={20} />Quero meu cartão</a>
        : <button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button>}</div>
    </Folha>
  );
}

export function FolhaCadastro({ d }: { d: Dados }) {
  const [nome, setNome] = useState(() => contatoSalvo(d.id).nome);
  const [tel, setTel] = useState(() => contatoSalvo(d.id).tel);
  const [aniv, setAniv] = useState("");
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const [feito, setFeito] = useState(false);
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (indo) return;
    if (nome.trim().length < 2) return setErro("Diga seu nome.");
    if (!telOk(tel)) return setErro("Digite o WhatsApp com DDD.");
    const [dd, mm] = aniv.split("/").map(Number);
    if (aniv && (aniv.length < 5 || mm < 1 || mm > 12 || dd < 1 || dd > new Date(2024, mm, 0).getDate())) return setErro("Confira o aniversário: dia e mês.");
    if (!aceite) return setErro("Marque que aceita receber as novidades.");
    setErro(null); setIndo(true);
    try {
      const r = await fetch("/api/cadastro", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId: d.id, origem: "site", nome: nome.trim(), whatsapp: tel, aceite, dia: aniv ? dd : null, mes: aniv ? mm : null }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) { setErro(j.error ?? "Não consegui salvar agora. Tente de novo."); return; }
      guardarContato(d.id, nome, tel);
      guardar(`orbi_lead_${d.id}`, 1);
      setFeito(true);
    } catch { setErro("Sem conexão agora. Tente de novo."); } finally { setIndo(false); }
  }
  if (feito) return <Folha rotulo="Cadastro feito"><div className={s.painelCorpo} style={{ paddingTop: 30, alignItems: "center", textAlign: "center" }}><Check /><div><h2 className={s.tituloFolha}>Tudo certo</h2><p className={s.apoio} style={{ marginTop: 6 }}>As novidades de {d.nome} chegam no seu WhatsApp.</p></div></div><div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div></Folha>;
  return (
    <Folha rotulo="Receber novidades">
      <form onSubmit={enviar}>
        <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
          <h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>Receba as novidades</h2>
          <CamposContato nome={nome} setNome={setNome} tel={tel} setTel={setTel} />
          <label className={s.campo}><span>Aniversário (opcional)</span><input value={aniv} onChange={(e) => { const n = e.target.value.replace(/\D/g, "").slice(0, 4); setAniv(n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n); }} inputMode="numeric" placeholder="dia/mês" /></label>
          <label className={s.aceite}><input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} /><span>Quero receber novidades de {d.nome} pelo WhatsApp. Posso sair quando quiser. <a href="/privacidade" target="_blank" rel="noopener" style={{ textDecoration: "underline" }}>Privacidade</a></span></label>
          {erro && <p className={s.erro} role="alert">{erro}</p>}
        </div>
        <div className={s.rodape}><button type="submit" disabled={indo} className={s.botaoGrande}>{indo ? "Salvando..." : "Quero receber"}</button></div>
      </form>
    </Folha>
  );
}

/* ---------- a casa ---------- */
const Nota = ({ n, t = 18 }: { n: number; t?: number }) => <span role="img" aria-label={`${n} de 5`} style={{ display: "inline-flex", gap: 1 }}>{[1, 2, 3, 4, 5].map((i) => <span key={i} style={{ color: i <= Math.round(n) ? "#111" : "#c9c9c9", display: "flex" }}><Ic n="estrela" t={t} cheio={i <= Math.round(n)} /></span>)}</span>;

export function Casa({ d }: { d: Dados }) {
  const [tudo, setTudo] = useState(false);
  const { eu, resumo, dono } = useContext(ClubeCtx);
  const nota = resumo ? (resumo.avaliacoes ? resumo.nota : null) : d.nota, avaliacoes = resumo?.avaliacoes ?? d.avaliacoes, fas = resumo?.fas ?? d.fas;
  const fotos = d.fotosSobre.length ? d.fotosSobre : [d.itens.find((i) => /evento/i.test(i.titulo))?.fotos[0] ?? d.itens.find((i) => i.fotos[0])?.fotos[0]].filter((f): f is string => !!f);
  const acoes = acoesDe(d).filter((a) => a.id === "whatsapp" || d.links.some((l) => l.id === a.id && l.tipo !== "link"));
  return (
    <div className={s.tela}>
      <div className={s.linhaTitulo}><h1 className={s.h1}>{d.mesa ? <>A casa <b>é sua</b></> : <>Conheça <b>{d.nome}</b></>}</h1><Lapis rotulo={`Editar ${d.nomeSobre}`} onClick={() => abrir("sobre")} /></div>
      {fotos.length === 1 && <span className={s.foto} style={{ height: 240, borderRadius: 36 }}><Img src={fotos[0]} alt={d.nome} sizes="440px" prioridade /></span>}
      {fotos.length > 1 && <div className={s.carrossel}>{fotos.map((f, n) => <span key={f} className={s.foto}><Img src={f} alt={`${d.nome}, foto ${n + 1}`} sizes="360px" prioridade={n === 0} /></span>)}</div>}
      {d.videosSobre.map((v) => <Video key={v} url={v} titulo={d.nome} />)}

      <div className={s.card} style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ flex: 1, lineHeight: 1.35 }}>
          <button type="button" style={{ minHeight: 30, display: "block" }} onClick={() => (nota != null ? pedirClube("avaliacoes") : abrir("avaliar"))}>{nota != null ? <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: 24, letterSpacing: "-.02em" }}>{nota.toFixed(1).replace(".", ",")}</b><Nota n={nota} /></span> : <b style={{ fontSize: 16 }}>Seja o primeiro a avaliar</b>}</button>
          {(avaliacoes > 0 || fas > 0) && <button type="button" style={{ fontSize: 14, color: "var(--suave)", minHeight: 28 }} onClick={() => pedirClube(fas > 0 ? "fas" : "avaliacoes")}>{[avaliacoes > 0 && `${avaliacoes} ${avaliacoes === 1 ? "avaliação" : "avaliações"}`, fas > 0 && `${fas} ${fas === 1 ? "fã" : "fãs"}`].filter(Boolean).join(", ")}</button>}
        </div>
        {!dono && <button type="button" aria-pressed={!!eu?.ehFa} className={`${s.pilula} ${eu?.ehFa ? s.pilulaOn : s.pilulaCinza}`} onClick={() => pedirClube("fa")}><Ic n="coracao" t={20} cheio={!!eu?.ehFa} />{eu?.ehFa ? "Sou fã" : "Virar fã"}</button>}
      </div>

      {d.sobre && <div><p className={tudo || d.sobre.length < 220 ? s.sobreTodo : s.sobreCurto}>{d.sobre}</p>{d.sobre.length >= 220 && <button type="button" className={s.link} aria-expanded={tudo} onClick={() => setTudo((v) => !v)}>{tudo ? "Ler menos" : "Ler mais"}</button>}</div>}

      {d.diferenciais.length > 0 && <div className={s.pilulas}>{d.diferenciais.map((x) => <div key={x.titulo} className={s.card} style={{ flex: "0 0 240px" }}><p style={{ margin: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>{x.titulo}</p>{x.texto && <p className={s.apoio} style={{ marginTop: 6 }}>{x.texto}</p>}</div>)}</div>}

      {(d.horario || d.enderecos.length > 0 || d.pagamentos.length > 0) && <div className={s.card} style={{ padding: "6px 18px" }}>
        {d.horario && <div className={s.dado}><Ic n="relogio" /><span><b>{d.horario.texto}</b>{d.horario.linhas.map((l) => <span key={l}>{l}</span>)}</span></div>}
        {d.enderecos.map((e) => <button key={e.id} type="button" className={s.dado} onClick={() => abrir("rota", e.id)}><Ic n="mapa" /><span><b>{d.enderecos.length > 1 ? e.nome : "Como chegar"}</b><span>{e.texto}</span></span><Ic n="avancar" t={18} /></button>)}
        {d.pagamentos.length > 0 && <div className={s.dado}><Ic n="cartao" /><span><b>Pagamento</b><span>{d.pagamentos.join(", ")}</span></span></div>}
      </div>}

      {acoes.length > 0 && <div className={s.atalhos}>{acoes.map((a) => <BotaoAcao key={a.id} a={a} className={s.atalho}><span className={s.redondo}><IcAcao a={a} /></span>{a.nome}</BotaoAcao>)}</div>}
      <Linha icone="sino" titulo="Receber novidades" sub="No seu WhatsApp" onClick={() => abrir("cadastro")} />
      <Rodape d={d} />
    </div>
  );
}
export function Rodape({ d }: { d: Dados }) {
  return <a className={s.link} style={{ alignSelf: "center" }} href={`/?de=${encodeURIComponent(d.slug)}`}>{d.gratis ? "Feito com Orbibox" : "Crie o Orbibox da sua marca"}</a>;
}
/** Marca com poucos itens: o que ela tem ligado aparece em linhas, sem repetir tag nem botão flutuante. */
export function Atalhos({ d }: { d: Dados }) {
  const { tags, flutuante } = useTags(d);
  const l = acoesDe(d).filter((a) => !flutuante.includes(a.id) && !tags.some((t) => t.id === a.id) && !["orbi", "catalogo", "cardapio", "voucher", "casa", "avaliar"].includes(a.id)).slice(0, 5);
  return <div style={{ display: "grid", gap: 10 }}>{l.map((a) => <BotaoAcao key={a.id} a={a} className={`${s.card} ${s.toque} ${s.linha}`}><span className={s.icCinza}><IcAcao a={a} /></span><span style={{ flex: 1, fontSize: 16, fontWeight: 700 }}>{a.nome}</span><Ic n="avancar" /></BotaoAcao>)}</div>;
}

/* ---------- rota, delivery, materiais ---------- */
export function FolhaRota({ d, id }: { d: Dados; id: string }) {
  const [copiado, setCopiado] = useState(false);
  const e = d.enderecos.find((x) => x.id === id) ?? (d.enderecos.length === 1 ? d.enderecos[0] : null);
  if (!e) return <Folha rotulo="Endereços"><div className={s.painelCorpo} style={{ paddingTop: 28 }}><h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>Onde você quer ir?</h2>{d.enderecos.map((x) => <Linha key={x.id} icone="mapa" titulo={x.nome} sub={x.texto} onClick={() => abrir("rota", x.id)} />)}</div></Folha>;
  const q = encodeURIComponent(consultaMapa(e.texto));
  return (
    <Folha rotulo="Como chegar">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div style={{ paddingRight: 56 }}><h2 className={s.tituloFolha}>{d.enderecos.length > 1 ? e.nome : "Como chegar"}</h2><p style={{ margin: "8px 0 0", fontSize: 16, lineHeight: 1.45 }}>{e.texto}</p></div>
        <Destino href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} nome="Google Maps" icone="mapa" clique="link" />
        <Destino href={`https://waze.com/ul?q=${q}&navigate=yes`} nome="Waze" icone="rota" clique="link" />
        <button type="button" className={`${s.card} ${s.toque} ${s.linha}`} onClick={async () => { try { await navigator.clipboard.writeText(e.texto); setCopiado(true); setTimeout(() => setCopiado(false), 1800); } catch { /* sem área de transferência */ } }}><span className={s.icCinza}><Ic n={copiado ? "certo" : "copiar"} /></span><span aria-live="polite" style={{ flex: 1, fontSize: 16, fontWeight: 700 }}>{copiado ? "Endereço copiado" : "Copiar endereço"}</span></button>
      </div>
    </Folha>
  );
}
export function FolhaDelivery({ d }: { d: Dados }) {
  return <Folha rotulo="Delivery"><div className={s.painelCorpo} style={{ paddingTop: 28 }}><h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>Peça por onde preferir</h2>{d.delivery.map((a) => <Destino key={a.id} href={a.url} nome={a.nome} icone={a.id === "whatsapp" ? "whats" : "moto"} clique={`delivery_${a.id}`} />)}</div></Folha>;
}
export function FolhaMateriais({ d }: { d: Dados }) {
  const [pedindo, setPedindo] = useState<string | null>(null);
  const [liberados, setLiberados] = useState<string[]>([]);
  const [nome, setNome] = useState(() => contatoSalvo(d.id).nome);
  const [tel, setTel] = useState(() => contatoSalvo(d.id).tel);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  useEffect(() => { contar("cta"); }, []);
  async function liberar(e: FormEvent, id: string, titulo: string) {
    e.preventDefault();
    if (!telOk(tel)) return setErro("Digite o WhatsApp com DDD.");
    setIndo(true); setErro(null);
    try {
      const r = await fetch("/api/leads/capturar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId: d.id, sessionId: sessaoAtual(), origem: "material", interesse: `Material: ${titulo}`.slice(0, 120), nome: nome.trim(), whatsapp: tel }) });
      const j = (await r.json()) as { error?: string };
      if (!r.ok) { setErro(j.error ?? "Não consegui salvar agora. Tente de novo."); return; }
      guardarContato(d.id, nome, tel);
      guardar(`orbi_lead_${d.id}`, 1);
      setLiberados((l) => [...l, id]); setPedindo(null);
    } catch { setErro("Sem conexão agora. Tente de novo."); } finally { setIndo(false); }
  }
  return <Folha rotulo="Materiais"><div className={s.painelCorpo} style={{ paddingTop: 28 }}><h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>Materiais</h2>{d.materiais.map((m) => {
    if (!m.contato || liberados.includes(m.id)) return <Destino key={m.id} href={m.url} nome={m.titulo} sub={m.descricao || (m.contato ? "Liberado, toque para baixar" : undefined)} icone="baixar" clique="link" />;
    if (pedindo !== m.id) return <Linha key={m.id} icone="arquivo" titulo={m.titulo} sub="Deixe seu contato para baixar" onClick={() => { setErro(null); setPedindo(m.id); }} />;
    return <form key={m.id} onSubmit={(e) => liberar(e, m.id, m.titulo)} style={{ display: "flex", flexDirection: "column", gap: 12 }}><p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{m.titulo}</p><CamposContato nome={nome} setNome={setNome} tel={tel} setTel={setTel} />{erro && <p className={s.erro} role="alert">{erro}</p>}<button type="submit" disabled={indo} className={s.botaoGrande}>{indo ? "Liberando..." : "Liberar material"}</button></form>;
  })}</div></Folha>;
}

/* ---------- avaliar ---------- */
const PALAVRA = ["", "Ruim", "Regular", "Bom", "Muito bom", "Excelente"];
export function FolhaAvaliar({ d }: { d: Dados }) {
  const { eu, dono } = useContext(ClubeCtx);
  const [escolhida, setNota] = useState(0);
  const [escrito, setTexto] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const [feito, setFeito] = useState(false);
  const google = d.links.find((l) => l.tipo === "avaliar");
  const nota = escolhida || eu?.minhaAvaliacao?.nota || 0;
  const texto = escrito ?? eu?.minhaAvaliacao?.comentario ?? "";
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!nota || indo || dono) return;
    // Sem login: a folha de entrar abre e a nota escolhida segue com a pessoa.
    if (!eu?.logado || !eu.userId) { fecharFolha(); pedirClube(`avaliar|${nota}`); return; }
    setIndo(true); setErro(null);
    const ok = await enviarAvaliacao(d.id, eu.userId, { nota, comentario: texto, completo: false, foto: true }).catch(() => false);
    setIndo(false);
    if (!ok) return setErro("Não consegui enviar agora. Tente de novo.");
    marcarInteresse(); setFeito(true);
  }
  if (feito) return <Folha rotulo="Avaliação enviada"><div className={s.painelCorpo} style={{ paddingTop: 30, alignItems: "center", textAlign: "center" }}><Check /><div><h2 className={s.tituloFolha}>Obrigado</h2><p className={s.apoio} style={{ marginTop: 6 }}>{nota >= 4 ? "Que bom que você gostou." : `A equipe de ${d.nome} vai ler com atenção.`}</p></div></div><div className={s.rodape}>{nota < 4 && d.whatsapp ? <a className={s.botaoGrande} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome} e quero contar como foi a minha experiência.`)} target="_blank" rel="noopener noreferrer" onClick={() => contar("whatsapp")}><Ic n="whats" t={20} />Falar com a equipe</a> : <button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button>}</div></Folha>;
  return (
    <Folha rotulo="Avaliar">
      <form onSubmit={enviar}>
        <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
          <h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>{d.mesa ? "Como foi a sua visita?" : "Como foi a sua experiência?"}</h2>
          <div>
            <div role="radiogroup" aria-label="Nota" style={{ display: "flex", justifyContent: "space-between" }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={nota === n} aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`} className={`${s.toque} ${s.estrela}`} style={{ color: n <= nota ? "#111" : "#9a9a9a" }} onClick={() => setNota(n)}><Ic n="estrela" t={42} cheio={n <= nota} /></button>)}</div>
            <p style={{ margin: "6px 0 0", minHeight: 22, textAlign: "center", fontSize: 15, fontWeight: 600 }} aria-live="polite">{PALAVRA[nota]}</p>
          </div>
          {nota > 0 && eu?.logado && <label className={s.campo}><span>Quer contar mais? (opcional)</span><textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value.slice(0, 500))} /></label>}
          {erro && <p className={s.erro} role="alert">{erro}</p>}
          {google && <Destino href={google.url} nome={google.nome} icone="estrela" clique="link" />}
          {d.depoimentos.length > 0 && <div><h3 className={s.h3}>Quem já avaliou</h3>{d.depoimentos.map((x) => <div key={x.id} className={s.card} style={{ marginBottom: 10 }}><p style={{ margin: "0 0 6px", display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 700 }}>{x.nome}<Nota n={x.nota} t={15} /></p><p className={s.apoio}>{x.texto}</p></div>)}</div>}
        </div>
        <div className={s.rodape}><button type="submit" disabled={!nota || indo || dono} className={s.botaoGrande}>{dono ? "Só os clientes avaliam" : indo ? "Enviando..." : eu?.minhaAvaliacao ? "Atualizar avaliação" : "Enviar avaliação"}</button></div>
      </form>
    </Folha>
  );
}
