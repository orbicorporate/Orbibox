"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { VoucherQRCode } from "@/components/mobile/VoucherQRCode";
import { useArrastarOrdem } from "@/lib/useArrastarOrdem";
import { consultaMapa } from "@/lib/enderecoMapa";
import { abrir, Brilho, CardFoto, Check, fecharFolha, Folha, guardar, Ic, ir, lembrarRolagem, lerGuardado, mascaraTel, reais, semAcento, SEM_CONTATO, telOk, Teste, trocar, useGuardado, zap, type Contato, type Dados, type Item, type NomeIcone, type Voucher } from "./base";
import s from "./vitrine.module.css";

/* ---------- tudo o que o Orbibox oferece, em uma lista só ---------- */
export type Acao = { id: string; nome: string; icone: NomeIcone; busca: string; url?: string; fazer?: () => void; foto?: string };
/** Só entra o que o negócio tem ligado. Serve o botão flutuante, os atalhos e a busca. */
export function acoesDe(d: Dados): Acao[] {
  const l: (Acao | false)[] = [
    !!d.reserva && { id: "reservar", nome: "Reservar mesa", icone: "reserva", busca: "reservar reserva mesa horario", fazer: () => ir("reservar") },
    { id: "orbi", nome: "Orbi IA", icone: "balao", busca: "orbi ia chat pergunta duvida", fazer: () => abrir("orbi") },
    !!d.whatsapp && { id: "whatsapp", nome: "WhatsApp", icone: "whats", busca: "whatsapp zap mensagem contato", url: zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}`) },
    d.secoes.length > 0 && { id: "cardapio", nome: "Cardápio", icone: "cardapio", busca: "cardapio menu pratos", fazer: () => ir("cardapio") },
    d.delivery.length > 0 && { id: "delivery", nome: "Delivery", icone: "moto", busca: "delivery entrega ifood rappi pedir", fazer: () => abrir("delivery") },
    d.vouchers.length > 0 && { id: "voucher", nome: "Vouchers", icone: "oferta", busca: "voucher oferta desconto cortesia promocao", fazer: () => ir("vouchers") },
    !!d.clube && { id: "fidelidade", nome: "Fidelidade", icone: "coroa", busca: "fidelidade clube pontos cartao", fazer: () => abrir("cartao") },
    !!d.gift && { id: "presente", nome: "Presentear", icone: "presente", busca: "presente presentear gift card vale", fazer: () => ir("presente") },
    !!d.endereco && { id: "rota", nome: "Como chegar", icone: "mapa", busca: "endereco mapa como chegar rota waze estacionamento", fazer: () => abrir("rota") },
    !!d.telefone && { id: "ligar", nome: "Ligar", icone: "telefone", busca: "ligar telefone", url: `tel:${d.telefone}` },
    { id: "avaliar", nome: "Avaliar", icone: "estrela", busca: "avaliar avaliacao nota estrela", fazer: () => abrir("avaliar") },
    { id: "novidades", nome: "Novidades", icone: "sino", busca: "novidades cadastro aniversario", fazer: () => abrir("cadastro") },
    d.materiais.length > 0 && { id: "materiais", nome: "Materiais", icone: "arquivo", busca: "materiais baixar guia pdf", fazer: () => abrir("materiais") },
    !!d.instagram && { id: "instagram", nome: "Instagram", icone: "instagram", busca: "instagram fotos", url: d.instagram },
    { id: "casa", nome: "A casa", icone: "casa", busca: "casa sobre historia horario pagamento", fazer: () => ir("casa") },
    !!d.site && { id: "site", nome: "Site", icone: "site", busca: "site", url: d.site },
  ];
  return [...l.filter((a): a is Acao => !!a), ...d.links.map((x): Acao => ({ id: x.id, nome: x.nome, icone: "link", busca: semAcento(x.nome), url: x.url }))];
}
/** O que pode virar tag: as ações e também qualquer item do catálogo, com a foto dele. */
function opcoesDeTag(d: Dados): Acao[] {
  return [...acoesDe(d), ...d.itens.map((i): Acao => ({ id: `item:${i.id}`, nome: i.titulo, icone: "cardapio", busca: "", foto: i.fotos[0], fazer: () => abrir("item", i.id) }))];
}

/* ---------- tags da página inicial: compridas, com a cor que o dono escolher, nunca repetem o botão flutuante ---------- */
const SEM_COR = "#ffffff";
const CORES = [
  { hex: "linear-gradient(135deg, #9a52ee, #5f18ad)", nome: "Roxo degradê" }, { hex: SEM_COR, nome: "Sem cor" }, { hex: "#111111", nome: "Preto" },
  { hex: "#9b1b30", nome: "Cereja" }, { hex: "#1e5a43", nome: "Verde" }, { hex: "#1e4e8c", nome: "Azul" }, { hex: "#8a4b08", nome: "Âmbar" },
];
type Tag = { id: string; cor: string };
/** Começa com voucher e fidelidade, mais o que o negócio tem e não caberia em outro lugar (delivery, materiais, links próprios). */
function useTags(d: Dados) {
  const padrao = useMemo(() => ["voucher", "fidelidade", "delivery", "materiais", ...d.links.map((l) => l.id)].map((id, n): Tag => ({ id, cor: CORES[n % CORES.length].hex })), [d]);
  const salvas = useGuardado<Tag[]>("tags2", padrao);
  const flutuante = useGuardado<string[]>("flutuante", FLUTUANTE_PADRAO);
  const opcoes = opcoesDeTag(d);
  const tags = salvas.flatMap((t) => { const a = opcoes.find((o) => o.id === t.id); return a && !flutuante.includes(t.id) ? [{ ...t, a }] : []; });
  const livres = opcoes.filter((o) => !flutuante.includes(o.id) && !tags.some((t) => t.id === o.id));
  return { tags, livres, padrao };
}
function detalhe(d: Dados, id: string): string | null {
  if (id === "voucher") return d.vouchers.length === 1 ? d.vouchers[0].titulo : `${d.vouchers.length} para você`;
  if (id === "fidelidade") return "Meu cartão";
  if (id === "delivery") return d.delivery.map((x) => x.nome).slice(0, 2).join(", ");
  return null;
}
export function Tags({ d }: { d: Dados }) {
  const { tags } = useTags(d);
  if (tags.length === 0) return null;
  return (
    <div className={`${s.tags} ${tags.length > 2 ? s.tagsRolam : ""}`} role="group" aria-label="Destaques">
      {tags.map(({ id, cor, a }) => {
        const sub = detalhe(d, id);
        return <BotaoAcao key={id} a={a} cor={cor} className={`${s.tag} ${cor === SEM_COR ? s.tagClara : ""}`}><span className={s.tagIcone}>{a.foto ? <Image src={a.foto} alt="" width={96} height={96} /> : <Ic n={a.icone} t={24} />}</span><span className={s.tagTexto}><b>{a.nome}</b>{sub && <span>{sub}</span>}</span></BotaoAcao>;
      })}
    </div>
  );
}
export function FolhaTags({ d }: { d: Dados }) {
  const { tags, livres, padrao } = useTags(d);
  const salvar = (l: Tag[]) => guardar("tags2", l.map(({ id, cor }) => ({ id, cor })));
  const chaves = tags.map((t) => t.id);
  const arrastar = useArrastarOrdem(chaves, (l) => salvar(l.flatMap((id) => tags.filter((t) => t.id === id))), "tags");
  const subir = (n: number) => { const l = [...tags]; [l[n - 1], l[n]] = [l[n], l[n - 1]]; salvar(l); };
  const nomeCor = (hex: string) => CORES.find((c) => c.hex === hex)?.nome ?? "Preto";
  const proxima = (hex: string) => CORES[(CORES.findIndex((c) => c.hex === hex) + 1) % CORES.length].hex;
  return (
    <Folha rotulo="Tags da página inicial">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div style={{ paddingRight: 56 }}><h2 className={s.tituloFolha}>Tags de destaque</h2><p className={s.apoio} style={{ marginTop: 6 }}>Toque na cor para trocar. Segure e arraste para ordenar.</p></div>
        {tags.length > 0 && <ul className={s.ordem}>
          {arrastar.ordenar(tags, (t) => t.id).map((t, n) => (
            <li key={t.id} {...arrastar.alvo(t.id)} {...arrastar.alca(t.id)} className={arrastar.arrastando === t.id ? s.levantado : ""}>
              <span style={{ color: "#8a8a8a", display: "flex" }}><Ic n="alca" t={20} /></span>
              <button type="button" data-sem-arrastar className={`${s.corTag} ${t.cor === SEM_COR ? s.corClara : ""}`} style={{ background: t.cor }} aria-label={`Cor de ${t.a.nome}: ${nomeCor(t.cor)}. Trocar`} onClick={() => salvar(tags.map((x) => x.id === t.id ? { ...x, cor: proxima(x.cor) } : x))}><Ic n={t.a.icone} t={20} /></button>
              <span className={s.ordemNome}>{t.a.nome}</span>
              <button type="button" data-sem-arrastar className={s.mini} disabled={n === 0} aria-label={`Subir ${t.a.nome}`} onClick={() => subir(n)}><Ic n="subir" t={18} /></button>
              <button type="button" data-sem-arrastar className={s.mini} aria-label={`Tirar ${t.a.nome}`} onClick={() => salvar(tags.filter((x) => x.id !== t.id))}><Ic n="fechar" t={18} /></button>
            </li>
          ))}
        </ul>}
        {livres.length > 0 && <div><h3 style={{ margin: "4px 0 12px", fontSize: 15, fontWeight: 700 }}>Adicionar</h3><div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{livres.map((a) => <button key={a.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} style={{ maxWidth: "100%" }} aria-label={`Adicionar ${a.nome}`} onClick={() => salvar([...tags, { id: a.id, cor: CORES[tags.length % CORES.length].hex }])}><span className={s.bolinha} style={{ background: "#f0f0f0", display: "flex", alignItems: "center", justifyContent: "center" }}>{a.foto ? <Image src={a.foto} alt="" fill sizes="40px" /> : <Ic n={a.icone} t={20} />}</span><span className={s.ordemNome}>{a.nome}</span><Ic n="mais" t={16} /></button>)}</div></div>}
        <p className={s.apoio}>O que já está no botão flutuante não aparece aqui, para não repetir.</p>
        <button type="button" className={s.link} style={{ alignSelf: "center" }} onClick={() => salvar(padrao)}>Voltar ao padrão</button>
      </div>
      <div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div>
    </Folha>
  );
}
export function BotaoAcao({ a, className, cor, children, depois, ...resto }: { a: Acao; className?: string; cor?: string; children: ReactNode; depois?: () => void; role?: string }) {
  if (a.url) return <a {...resto} style={cor ? { background: cor } : undefined} className={className} href={a.url} {...(a.url.startsWith("tel:") ? {} : { target: "_blank", rel: "noopener noreferrer" })} onClick={depois}>{children}</a>;
  return <button {...resto} type="button" style={cor ? { background: cor } : undefined} className={className} onClick={() => { depois?.(); a.fazer?.(); }}>{children}</button>;
}

/* ---------- botão flutuante: quem cuida do Orbibox escolhe o que ele faz ---------- */
export const FLUTUANTE_PADRAO = ["reservar", "orbi", "whatsapp", "presente", "rota"];
const MAX_FLUTUANTE = 5;
export function Flutuante({ d }: { d: Dados }) {
  const ids = useGuardado<string[]>("flutuante", FLUTUANTE_PADRAO);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const todas = acoesDe(d);
  const acoes = ids.map((i) => todas.find((a) => a.id === i)).filter((a): a is Acao => !!a);

  useEffect(() => {
    if (!aberto) return;
    caixa.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setAberto(false); caixa.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus(); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const l = Array.from(caixa.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
      const n = l.indexOf(document.activeElement as HTMLElement);
      l[(n + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length]?.focus();
    };
    const sair = () => setAberto(false);
    window.addEventListener("keydown", tecla);
    window.addEventListener("popstate", sair);
    return () => { window.removeEventListener("keydown", tecla); window.removeEventListener("popstate", sair); };
  }, [aberto]);

  if (acoes.length === 0) return null;
  if (acoes.length === 1) return <BotaoAcao a={acoes[0]} className={`${s.fab} ${s.roxo}`}><Ic n={acoes[0].icone} t={27} /><span className={s.soLeitor}>{acoes[0].nome}</span></BotaoAcao>;
  return (
    <div ref={caixa} style={{ position: "relative", flex: "none" }}>
      {aberto && <button type="button" className={s.fundoFab} aria-label="Fechar opções" tabIndex={-1} onClick={() => setAberto(false)} />}
      {aberto && (
        <div role="menu" aria-label="O que você quer fazer?" className={s.leque}>
          {acoes.map((a, n) => (
            <div key={a.id} role="none" style={{ animationDelay: `${(acoes.length - 1 - n) * 28}ms` }}>
              <BotaoAcao a={a} role="menuitem" className={s.opcao} depois={() => setAberto(false)}><span>{a.nome}</span><span className={s.opcaoIcone}><Ic n={a.icone} /></span></BotaoAcao>
            </div>
          ))}
        </div>
      )}
      <button type="button" className={`${s.fab} ${s.roxo}`} aria-haspopup="menu" aria-expanded={aberto} aria-label={aberto ? "Fechar opções" : "O que você quer fazer?"} onClick={() => setAberto((v) => !v)}><span className={`${s.gira} ${aberto ? s.girado : ""}`}><Ic n="mais" t={28} /></span></button>
    </div>
  );
}

export function FolhaBotao({ d }: { d: Dados }) {
  const ids = useGuardado<string[]>("flutuante", FLUTUANTE_PADRAO);
  const todas = acoesDe(d);
  const ligados = ids.filter((i) => todas.some((a) => a.id === i));
  const alternar = (id: string) => guardar("flutuante", ligados.includes(id) ? ligados.filter((x) => x !== id) : [...ligados, id].slice(0, MAX_FLUTUANTE));
  return (
    <Folha rotulo="Botão flutuante">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div style={{ paddingRight: 56 }}>
          <h2 className={s.tituloFolha}>Botão flutuante</h2>
          <p className={s.apoio} style={{ marginTop: 6 }} aria-live="polite">{ligados.length === 0 ? "Desligado." : ligados.length === 1 ? "Abre direto no toque." : `Abre um menu com ${ligados.length} opções.`}</p>
        </div>
        <div className={s.grade} role="group" aria-label={`Escolha até ${MAX_FLUTUANTE}`}>
          {todas.map((a) => {
            const n = ligados.indexOf(a.id);
            return <button key={a.id} type="button" aria-pressed={n >= 0} disabled={n < 0 && ligados.length >= MAX_FLUTUANTE} className={`${s.escolha} ${n >= 0 ? s.escolhaOn : ""}`} onClick={() => alternar(a.id)}><Ic n={a.icone} /><span style={{ flex: 1 }}>{a.nome}</span>{n >= 0 && <b>{n + 1}</b>}</button>;
          })}
        </div>
        <p className={s.apoio}>Até {MAX_FLUTUANTE}, na ordem em que você tocar. Vale só neste aparelho durante o teste.</p>
      </div>
      <div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div>
    </Folha>
  );
}

/* ---------- item ---------- */
const ehOrcamento = (t: string) => /evento|pacote/i.test(t);
const NENHUMA: string[] = [];
export function FolhaItem({ d, item, prato, pai, reservar }: { d: Dados; item: Item; prato: boolean; pai?: Item; reservar: (motivo: string | null) => void }) {
  const [foto, setFoto] = useState(0);
  const [copiado, setCopiado] = useState(false);
  const curtidas = useGuardado<string[]>("curtidas", NENHUMA);
  const curtiu = curtidas.includes(item.id);
  const outros = prato ? [] : d.itens.filter((i) => i.id !== item.id && i.fotos[0]).slice(0, 5);
  const orcamento = ehOrcamento(pai?.titulo ?? item.titulo);
  const conversa = zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}. Quero saber mais sobre ${item.titulo}.`);
  // A reserva só leva um motivo quando é uma data especial com preço (Ano Novo), não um prato do dia a dia.
  const base = pai ?? item;
  const motivo = (prato && !pai) || base.preco == null ? null : base.titulo;
  const comFoto = item.lista?.itens.filter((x) => x.fotos[0]) ?? [];
  const semFoto = item.lista?.itens.filter((x) => !x.fotos[0]) ?? [];
  const zapPrincipal = (orcamento || !d.reserva) && !!d.whatsapp;

  async function compartilhar() {
    try {
      if (navigator.share) await navigator.share({ title: `${item.titulo} · ${d.nome}`, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setCopiado(true); setTimeout(() => setCopiado(false), 1800); }
    } catch { /* a pessoa fechou o compartilhar */ }
  }
  return (
    <Folha rotulo={item.titulo} memoria={item.id}>
      {item.fotos.length > 0 && (
        <div style={{ position: "relative" }}>
          <div className={s.galeria} onScroll={(e) => setFoto(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
            {item.fotos.map((f, n) => <span key={f} className={s.foto} style={{ height: "min(420px, 50dvh)" }}><Image src={f} alt={n === 0 ? item.titulo : `${item.titulo}, foto ${n + 1}`} fill sizes="440px" loading={n === 0 ? "eager" : "lazy"} /></span>)}
          </div>
          {item.fotos.length > 1 && <span className={s.etiqueta} style={{ top: "auto", bottom: 14 }}>{foto + 1} de {item.fotos.length}</span>}
        </div>
      )}
      <div className={s.painelCorpo} style={item.fotos.length ? undefined : { paddingTop: 76 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className={s.tituloFolha} style={{ paddingTop: 6 }}>{item.titulo}</h2>
            {pai && <p className={s.apoio} style={{ marginTop: 4 }}>{pai.titulo}</p>}
            {item.preco != null && <p style={{ margin: "8px 0 0", fontSize: 20, fontWeight: 600 }}>{reais(item.preco)}</p>}
          </div>
          <button type="button" className={s.redondo} aria-pressed={curtiu} aria-label={curtiu ? "Descurtir" : "Curtir"} style={{ color: curtiu ? "#c4202f" : undefined }} onClick={() => guardar("curtidas", curtiu ? curtidas.filter((x) => x !== item.id) : [...curtidas, item.id])}><Ic n="coracao" cheio={curtiu} /></button>
          <button type="button" className={s.redondo} aria-label={copiado ? "Link copiado" : "Compartilhar"} onClick={compartilhar}><Ic n={copiado ? "certo" : "compartilhar"} /></button>
        </div>
        {item.descricao && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: "#3f3f3f", whiteSpace: "pre-line" }}>{item.descricao}</p>}
        {!!item.destaques?.length && <ul className={s.destaques}>{item.destaques.map((x) => <li key={x}><Ic n="certo" t={18} />{x}</li>)}</ul>}
        {item.anexos?.map((a) => <a key={a.url} className={s.pilula} style={{ alignSelf: "flex-start" }} href={a.url} target="_blank" rel="noopener noreferrer"><Ic n="arquivo" t={20} />{a.nome}</a>)}
        {item.lista && (
          <section aria-label={item.lista.titulo}>
            <div className={s.linhaTitulo} style={{ marginBottom: 10 }}><h3 className={s.h2}>{item.lista.titulo}</h3><span style={{ fontSize: 14, color: "var(--suave)" }}>{item.lista.itens.length}</span></div>
            <div className={s.grade}>{comFoto.map((x, n) => { const largo = comFoto.length % 2 === 1 && n === 0; return <CardFoto key={x.id} nome={x.nome} sub={x.esgotado ? "Esgotado" : x.preco != null ? reais(x.preco) : null} foto={x.fotos[0]} largo={largo} alto={largo ? 210 : 176} onClick={(e) => { lembrarRolagem(item.id, e.currentTarget); abrir("opcao", `${item.id}~${x.id}`); }} />; })}</div>
            {semFoto.length > 0 && <p className={s.apoio} style={{ marginTop: comFoto.length ? 12 : 0, fontSize: 15 }}>{comFoto.length ? "Também tem " : ""}{semFoto.map((x) => x.preco != null ? `${x.nome} (${reais(x.preco)})` : x.nome).join(", ")}.</p>}
          </section>
        )}
        {outros.length > 0 && (
          <div>
            <h3 style={{ margin: "4px 0 12px", fontSize: 15, fontWeight: 700 }}>Veja também</h3>
            <div className={s.pilulas}>{outros.map((i) => <button key={i.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} onClick={() => trocar("item", i.id)}><span className={s.bolinha}><Image src={i.fotos[0]} alt="" fill sizes="40px" /></span>{i.titulo}</button>)}</div>
          </div>
        )}
      </div>
      <div className={s.rodape}>
        <button type="button" className={s.redondo} style={{ width: 56, height: 56 }} aria-label="Perguntar à Orbi" onClick={() => abrir("orbi")}><Brilho /></button>
        {zapPrincipal ? <a className={s.botaoGrande} href={conversa} target="_blank" rel="noopener noreferrer"><Ic n="whats" t={20} />{orcamento ? "Pedir orçamento" : "Perguntar"}</a>
          : d.reserva && <button type="button" className={s.botaoGrande} onClick={() => reservar(motivo)}>Reservar mesa</button>}
      </div>
    </Folha>
  );
}

/* ---------- vouchers, clube, pontos, presente e novidades ---------- */
type Pego = { id: string; titulo: string; ate: string | null };
const SEM_VOUCHER: Pego[] = [];
const valido = (p: Pego, agora: number) => !p.ate || new Date(p.ate).getTime() > agora;
const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function Linha({ icone, titulo, sub, onClick }: { icone: NomeIcone; titulo: string; sub?: string; onClick: () => void }) {
  return (
    <button type="button" className={`${s.card} ${s.toque} ${s.linha}`} onClick={onClick}>
      <span className={s.icCinza}><Ic n={icone} /></span>
      <span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{titulo}</span>{sub && <span style={{ fontSize: 14, color: "var(--suave)" }}>{sub}</span>}</span>
      <Ic n="avancar" />
    </button>
  );
}

export function Vouchers({ d }: { d: Dados }) {
  const pegos = useGuardado<Pego[]>("vouchers", SEM_VOUCHER);
  const [agora] = useState(() => Date.now());
  return (
    <div className={s.tela}>
      <h1 className={s.h1}>Vouchers para <b>voltar sempre</b></h1>
      {d.vouchers.map((v) => {
        const meu = pegos.find((p) => p.id === v.id && valido(p, agora));
        const fim = !meu && v.restam === 0;
        return (
          <article key={v.id} className={s.bilhete}>
            {v.foto && <span className={s.foto} style={{ height: 210 }}><Image src={v.foto} alt="" fill sizes="440px" /><span className={s.etiqueta}>Cortesia</span></span>}
            <div style={{ padding: "20px 22px 18px" }}>
              <h2 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: "-.02em" }}>{v.titulo}</h2>
              {v.descricao && <p className={s.apoio} style={{ marginTop: 6 }}>{v.descricao}</p>}
            </div>
            <div className={s.corte} />
            <div style={{ padding: "18px 22px 20px", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>
                {meu ? (meu.ate ? `Seu até ${dataCurta(meu.ate)}` : "Já é seu")
                  : v.restam != null && v.total ? <><p style={{ margin: "0 0 8px" }}>{fim ? "Esgotado" : `Restam ${v.restam} de ${v.total}`}</p><div className={s.medidor}><i style={{ width: `${(v.restam / v.total) * 100}%` }} /></div></>
                  : "Pegue e use na casa"}
              </div>
              <button type="button" disabled={fim} className={s.botaoEscuro} onClick={() => abrir("voucher", v.id)}><Ic n="oferta" t={20} />{meu ? "Usar" : "Pegar"}</button>
            </div>
          </article>
        );
      })}
      {d.vouchers.length === 0 && <div className={s.card} style={{ textAlign: "center", padding: 32 }}><p style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Nenhum voucher agora</p><p className={s.apoio} style={{ marginTop: 6 }}>Cadastre-se para saber do próximo.</p></div>}
      {d.clube && (
        <button type="button" className={`${s.clube} ${s.toque}`} onClick={() => abrir("cartao")}>
          <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><Ic n="coroa" t={26} /><span style={{ fontSize: 13, fontWeight: 600 }}>Exemplo</span></span>
          <span style={{ lineHeight: 1.2 }}><span style={{ display: "block", fontSize: 26, fontWeight: 700, letterSpacing: "-.02em" }}>{d.clube.nome}</span><span style={{ fontSize: 14, color: "#d0d0d0" }}>{d.clube.usos} usos por mês e pontos a cada visita</span></span>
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
const contatoSalvo = () => lerGuardado<Contato>("contato", SEM_CONTATO);

export function FolhaVoucher({ d, v, reservar }: { d: Dados; v: Voucher; reservar: (motivo: string | null) => void }) {
  const pegos = useGuardado<Pego[]>("vouchers", SEM_VOUCHER);
  const [agora] = useState(() => Date.now());
  const meu = pegos.find((p) => p.id === v.id && valido(p, agora));
  const [nome, setNome] = useState(() => contatoSalvo().nome);
  const [tel, setTel] = useState(() => contatoSalvo().tel);
  const [erro, setErro] = useState<string | null>(null);
  function pegar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return setErro("Diga seu nome.");
    if (tel && !telOk(tel)) return setErro("Digite o WhatsApp com DDD ou deixe em branco.");
    guardar("contato", { nome: nome.trim(), tel });
    guardar("vouchers", [...pegos.filter((p) => p.id !== v.id), { id: v.id, titulo: v.titulo, ate: v.dias ? new Date(Date.now() + v.dias * 86400000).toISOString() : null }]);
  }
  if (meu) return (
    <Folha rotulo="Seu voucher">
      <div className={s.painelCorpo} style={{ paddingTop: 30, alignItems: "center", textAlign: "center" }}>
        <Check />
        <div><h2 className={s.tituloFolha}>{v.titulo}</h2><p className={s.apoio} style={{ marginTop: 6 }}>Mostre ao garçom{meu.ate ? ` até ${dataCurta(meu.ate)}` : ""}. Vale uma vez.</p></div>
        <VoucherQRCode code="PREVIA" size={170} legenda={null} />
        <Teste />
      </div>
      <div className={s.rodape}>{d.reserva ? <button type="button" className={s.botaoGrande} onClick={() => reservar(`Voucher ${v.titulo}`)}>Reservar mesa</button> : <button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button>}</div>
    </Folha>
  );
  return (
    <Folha rotulo={`Pegar voucher ${v.titulo}`}>
      {v.foto && <span className={s.foto} style={{ height: 200 }}><Image src={v.foto} alt="" fill sizes="440px" /><span className={s.etiqueta}>Cortesia</span></span>}
      <form onSubmit={pegar}>
        <div className={s.painelCorpo} style={v.foto ? undefined : { paddingTop: 76 }}>
          <div><h2 className={s.tituloFolha}>{v.titulo}</h2><p className={s.apoio} style={{ marginTop: 6 }}>{v.restam === 0 ? "Esgotado." : v.descricao ?? (v.dias ? `Válido por ${v.dias} dias depois de pegar.` : `Use na ${d.nome}.`)}</p></div>
          {v.restam !== 0 && <CamposContato nome={nome} setNome={setNome} tel={tel} setTel={setTel} opcional />}
          {erro && <p className={s.erro} role="alert">{erro}</p>}
        </div>
        <div className={s.rodape}><button type="submit" disabled={v.restam === 0} className={s.botaoGrande}>Pegar voucher</button></div>
      </form>
    </Folha>
  );
}

/** Cartão do cliente: clube e pontos. Os números são de exemplo; no Orbibox real vêm do cartão de cada pessoa. */
export function FolhaCartao({ clube }: { clube: NonNullable<Dados["clube"]> }) {
  const saldo = 120, premios = [{ n: "Caipirinha", p: 100 }, { n: "Sobremesa", p: 150 }];
  return (
    <Folha rotulo="Meu cartão">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div><h2 className={s.tituloFolha}>Meu cartão</h2><p className={s.apoio} style={{ marginTop: 6 }}>Exemplo com números de teste.</p></div>
        <div className={s.clube}>
          <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 15, fontWeight: 600 }}>{clube.nome}<Ic n="coroa" /></span>
          <span style={{ lineHeight: 1.2 }}><span style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-.03em" }}>{clube.usos}</span> <span style={{ fontSize: 15, color: "#d0d0d0" }}>de {clube.usos} usos neste mês</span></span>
        </div>
        <div className={s.card}>
          <p style={{ margin: 0, fontSize: 15 }}><b style={{ fontSize: 28, letterSpacing: "-.02em" }}>{saldo}</b> pontos</p>
          {premios.map((x) => <div key={x.n} style={{ marginTop: 16 }}><p style={{ margin: "0 0 8px", display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 600 }}><span>{x.n}</span><span style={{ color: "var(--suave)" }}>{saldo >= x.p ? "Pode trocar" : `Faltam ${x.p - saldo}`}</span></p><div className={s.medidor}><i style={{ width: `${Math.min(100, (saldo / x.p) * 100)}%` }} /></div></div>)}
        </div>
        <div style={{ textAlign: "center" }}><VoucherQRCode code="PREVIA" size={150} legenda={null} /><p className={s.apoio} style={{ marginTop: 12 }}>Mostre ao garçom ao pedir ou pagar.</p></div>
      </div>
    </Folha>
  );
}

export function FolhaCadastro({ d }: { d: Dados }) {
  const [nome, setNome] = useState(() => contatoSalvo().nome);
  const [tel, setTel] = useState(() => contatoSalvo().tel);
  const [aniv, setAniv] = useState("");
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return setErro("Diga seu nome.");
    if (!telOk(tel)) return setErro("Digite o WhatsApp com DDD.");
    if (aniv) {
      const [dd, mm] = aniv.split("/").map(Number);
      if (aniv.length < 5 || mm < 1 || mm > 12 || dd < 1 || dd > new Date(2024, mm, 0).getDate()) return setErro("Confira o aniversário, dia e mês.");
    }
    if (!aceite) return setErro("Marque que quer receber as novidades.");
    guardar("contato", { nome: nome.trim(), tel });
    setErro(null); setFeito(true);
  }
  if (feito) return <Folha rotulo="Cadastro feito"><div className={s.painelCorpo} style={{ paddingTop: 30, alignItems: "center", textAlign: "center" }}><Check /><div><h2 className={s.tituloFolha}>Tudo certo</h2><p className={s.apoio} style={{ marginTop: 6 }}>As novidades da {d.nome} chegam no seu WhatsApp.</p></div><Teste /></div><div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div></Folha>;
  return (
    <Folha rotulo="Receber novidades">
      <form onSubmit={enviar}>
        <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
          <h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>Receba as novidades</h2>
          <CamposContato nome={nome} setNome={setNome} tel={tel} setTel={setTel} />
          <label className={s.campo}><span>Aniversário (opcional)</span><input value={aniv} onChange={(e) => { const n = e.target.value.replace(/\D/g, "").slice(0, 4); setAniv(n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n); }} inputMode="numeric" placeholder="dia/mês" /></label>
          <label className={s.aceite}><input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} /><span>Quero receber novidades da {d.nome} pelo WhatsApp. Posso sair quando quiser.</span></label>
          {erro && <p className={s.erro} role="alert">{erro}</p>}
        </div>
        <div className={s.rodape}><button type="submit" className={s.botaoGrande}>Quero receber</button></div>
      </form>
    </Folha>
  );
}

/* ---------- a casa ---------- */
const Nota = ({ n, t = 18 }: { n: number; t?: number }) => <span role="img" aria-label={`${n} de 5`} style={{ display: "inline-flex", gap: 1 }}>{[1, 2, 3, 4, 5].map((i) => <span key={i} style={{ color: i <= Math.round(n) ? "#111" : "#c9c9c9", display: "flex" }}><Ic n="estrela" t={t} cheio={i <= Math.round(n)} /></span>)}</span>;

export function Casa({ d }: { d: Dados }) {
  const [tudo, setTudo] = useState(false);
  const fa = useGuardado<boolean>("fa", false);
  const foto = d.itens.find((i) => /evento/i.test(i.titulo))?.fotos[0] ?? d.itens.find((i) => i.fotos[0])?.fotos[0];
  const acoes = acoesDe(d).filter((a) => ["whatsapp", "ligar", "instagram", "site"].includes(a.id));
  return (
    <div className={s.tela}>
      <h1 className={s.h1}>A casa <b>é sua</b></h1>
      {foto && <span className={s.foto} style={{ height: 240, borderRadius: 36 }}><Image src={foto} alt={`Salão da ${d.nome}`} fill sizes="440px" priority /></span>}

      <div className={s.card} style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <button type="button" style={{ flex: 1, lineHeight: 1.35, minHeight: 48 }} onClick={() => abrir("avaliar")}>
          {d.nota != null ? <><span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: 24, letterSpacing: "-.02em" }}>{d.nota.toFixed(1).replace(".", ",")}</b><Nota n={d.nota} /></span><span style={{ fontSize: 14, color: "var(--suave)" }}>{d.avaliacoes} {d.avaliacoes === 1 ? "avaliação" : "avaliações"}, {d.fas + (fa ? 1 : 0)} fãs</span></> : <b style={{ fontSize: 16 }}>Seja o primeiro a avaliar</b>}
        </button>
        <button type="button" aria-pressed={fa} className={`${s.pilula} ${fa ? s.pilulaOn : s.pilulaCinza}`} onClick={() => guardar("fa", !fa)}><Ic n="coracao" t={20} cheio={fa} />{fa ? "Sou fã" : "Virar fã"}</button>
      </div>

      {d.sobre && <div><p className={tudo ? s.sobreTodo : s.sobreCurto}>{d.sobre}</p><button type="button" className={s.link} aria-expanded={tudo} onClick={() => setTudo((v) => !v)}>{tudo ? "Ler menos" : "Ler mais"}</button></div>}

      {d.diferenciais.length > 0 && <div className={s.pilulas}>{d.diferenciais.map((x) => <div key={x.titulo} className={s.card} style={{ flex: "0 0 240px" }}><p style={{ margin: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>{x.titulo}</p>{x.texto && <p className={s.apoio} style={{ marginTop: 6 }}>{x.texto}</p>}</div>)}</div>}

      <div className={s.card} style={{ padding: "6px 18px" }}>
        <div className={s.dado}><Ic n="relogio" /><span><b>{d.horario}</b><span>Segunda a sábado, 12h às 23h</span><span>Domingo e feriado, 12h às 22h</span></span></div>
        {d.endereco && <button type="button" className={s.dado} onClick={() => abrir("rota")}><Ic n="mapa" /><span><b>Como chegar</b><span>{d.endereco}</span></span><Ic n="avancar" t={18} /></button>}
        {d.pagamentos.length > 0 && <div className={s.dado}><Ic n="cartao" /><span><b>Pagamento</b><span>{d.pagamentos.join(", ")}</span></span></div>}
      </div>

      {acoes.length > 0 && <div className={s.atalhos} style={{ gridTemplateColumns: `repeat(${acoes.length}, 1fr)` }}>{acoes.map((a) => <BotaoAcao key={a.id} a={a} className={s.atalho}><span className={s.redondo}><Ic n={a.icone} /></span>{a.nome}</BotaoAcao>)}</div>}

      <Linha icone="alca" titulo="Escolher as tags" sub="Ajuste do painel, aqui para teste" onClick={() => abrir("tags")} />
      <Linha icone="ajuste" titulo="Escolher o botão flutuante" sub="Ajuste do painel, aqui para teste" onClick={() => abrir("botao")} />
      <Rodape d={d} />
    </div>
  );
}
export function Rodape({ d }: { d: Dados }) {
  return <a className={s.link} style={{ alignSelf: "center" }} href={`/?de=${encodeURIComponent(d.slug)}`}>Crie o Orbibox da sua marca</a>;
}

/* ---------- rota, delivery, materiais ---------- */
function Destino({ href, nome, sub, icone }: { href: string; nome: string; sub?: string; icone: NomeIcone }) {
  return <a className={`${s.card} ${s.toque} ${s.linha}`} href={href} target="_blank" rel="noopener noreferrer"><span className={s.icCinza}><Ic n={icone} /></span><span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{nome}</span>{sub && <span style={{ fontSize: 14, color: "var(--suave)" }}>{sub}</span>}</span><Ic n="avancar" /></a>;
}
export function FolhaRota({ endereco }: { endereco: string }) {
  const [copiado, setCopiado] = useState(false);
  const q = encodeURIComponent(consultaMapa(endereco));
  return (
    <Folha rotulo="Como chegar">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div style={{ paddingRight: 56 }}><h2 className={s.tituloFolha}>Como chegar</h2><p style={{ margin: "8px 0 0", fontSize: 16, lineHeight: 1.45 }}>{endereco}</p></div>
        <Destino href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} nome="Google Maps" icone="mapa" />
        <Destino href={`https://waze.com/ul?q=${q}&navigate=yes`} nome="Waze" icone="rota" />
        <button type="button" className={`${s.card} ${s.toque} ${s.linha}`} onClick={async () => { try { await navigator.clipboard.writeText(endereco); setCopiado(true); setTimeout(() => setCopiado(false), 1800); } catch { /* sem área de transferência */ } }}><span className={s.icCinza}><Ic n={copiado ? "certo" : "copiar"} /></span><span aria-live="polite" style={{ flex: 1, fontSize: 16, fontWeight: 700 }}>{copiado ? "Endereço copiado" : "Copiar endereço"}</span></button>
      </div>
    </Folha>
  );
}
export function FolhaDelivery({ d }: { d: Dados }) {
  return <Folha rotulo="Delivery"><div className={s.painelCorpo} style={{ paddingTop: 28 }}><h2 className={s.tituloFolha}>Peça por onde preferir</h2>{d.delivery.map((a) => <Destino key={a.id} href={a.url} nome={a.nome} icone="moto" />)}</div></Folha>;
}
export function FolhaMateriais({ d }: { d: Dados }) {
  const contato = useGuardado<Contato>("contato", SEM_CONTATO);
  const liberado = !!contato.nome && telOk(contato.tel);
  return <Folha rotulo="Materiais"><div className={s.painelCorpo} style={{ paddingTop: 28 }}><h2 className={s.tituloFolha}>Materiais</h2>{d.materiais.map((m) => m.contato && !liberado
    ? <Linha key={m.id} icone="arquivo" titulo={m.titulo} sub="Deixe seu contato para baixar" onClick={() => abrir("cadastro")} />
    : <Destino key={m.id} href={m.url} nome={m.titulo} sub={m.descricao || undefined} icone="baixar" />)}</div></Folha>;
}

/* ---------- avaliar ---------- */
const PALAVRA = ["", "Ruim", "Regular", "Bom", "Muito bom", "Excelente"];
export function FolhaAvaliar({ d }: { d: Dados }) {
  const [nota, setNota] = useState(0);
  const [texto, setTexto] = useState("");
  const [feito, setFeito] = useState(false);
  if (feito) return <Folha rotulo="Avaliação enviada"><div className={s.painelCorpo} style={{ paddingTop: 30, alignItems: "center", textAlign: "center" }}><Check /><div><h2 className={s.tituloFolha}>Obrigado</h2><p className={s.apoio} style={{ marginTop: 6 }}>{nota >= 4 ? "Que bom que você gostou." : `A equipe da ${d.nome} vai ler com atenção.`}</p></div><Teste /></div><div className={s.rodape}>{nota < 4 && d.whatsapp ? <a className={s.botaoGrande} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome} e quero contar como foi a minha visita.`)} target="_blank" rel="noopener noreferrer"><Ic n="whats" t={20} />Falar com a equipe</a> : <button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button>}</div></Folha>;
  return (
    <Folha rotulo="Avaliar">
      <form onSubmit={(e) => { e.preventDefault(); if (nota) setFeito(true); }}>
        <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
          <h2 className={s.tituloFolha} style={{ paddingRight: 56 }}>Como foi a sua visita?</h2>
          <div>
            <div role="radiogroup" aria-label="Nota" style={{ display: "flex", justifyContent: "space-between" }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={nota === n} aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`} className={s.toque} style={{ width: 60, height: 60, display: "flex", alignItems: "center", justifyContent: "center", color: n <= nota ? "#111" : "#9a9a9a" }} onClick={() => setNota(n)}><Ic n="estrela" t={42} cheio={n <= nota} /></button>)}</div>
            <p style={{ margin: "6px 0 0", minHeight: 22, textAlign: "center", fontSize: 15, fontWeight: 600 }} aria-live="polite">{PALAVRA[nota]}</p>
          </div>
          {nota > 0 && <label className={s.campo}><span>Quer contar mais? (opcional)</span><textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value.slice(0, 500))} /></label>}
          {d.depoimentos.length > 0 && <div><h3 style={{ margin: "4px 0 12px", fontSize: 15, fontWeight: 700 }}>Quem já foi</h3>{d.depoimentos.slice(0, 5).map((x) => <div key={x.id} className={s.card} style={{ marginBottom: 10 }}><p style={{ margin: "0 0 6px", display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 700 }}>{x.nome}<Nota n={x.nota} t={15} /></p><p className={s.apoio}>{x.texto}</p></div>)}</div>}
        </div>
        <div className={s.rodape}><button type="submit" disabled={!nota} className={s.botaoGrande}>Enviar avaliação</button></div>
      </form>
    </Folha>
  );
}

/* ---------- chat da Orbi: a mesma inteligência do Orbibox atual ---------- */
export type Fala = { role: "visitor" | "agent"; content: string; erro?: boolean };
function Texto({ t }: { t: string }) {
  const limpo = t.replace(/\[\[[^\]]*\]\]/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return <>{limpo.split("\n").map((l, i) => {
    const item = /^[-*•]\s+/.test(l.trim());
    return <span key={i} style={{ display: "block", minHeight: l.trim() ? undefined : 8, paddingLeft: item ? 14 : 0, textIndent: item ? -14 : 0 }}>{item ? "• " : ""}{l.replace(/^\s*[-*•]\s+/, "").split(/(\*\*[^*]+\*\*)/g).map((p, j) => p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={j}>{p.slice(2, -2)}</b> : p)}</span>;
  })}</>;
}
export function FolhaOrbi({ d, falas, pensando, perguntar }: { d: Dados; falas: Fala[]; pensando: boolean; perguntar: (t: string) => void }) {
  const [texto, setTexto] = useState("");
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => { if (falas.length) fim.current?.scrollIntoView({ block: "end" }); }, [falas.length, pensando]);
  const enviar = (t: string) => { if (!t.trim() || pensando) return; setTexto(""); perguntar(t.trim()); };
  return (
    <Folha rotulo="Conversa com a Orbi" cheia>
      <div className={s.conversa} aria-live="polite">
        {falas.length === 0 && (
          <div style={{ margin: "auto 0", display: "flex", flexDirection: "column", gap: 20 }}>
            <p className={s.h1}>Pergunte <b>o que quiser</b></p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{d.perguntas.map((q) => <button key={q} type="button" className={s.pilula} onClick={() => enviar(q)}>{q}</button>)}</div>
          </div>
        )}
        {falas.map((f, i) => {
          const itens = f.role === "agent" ? [...f.content.matchAll(/\[\[produto:([^\]]+)\]\]/g)].map((m) => d.itens.find((x) => x.id === m[1].trim())).filter((x): x is Item => !!x) : [];
          return (
            <div key={i} className={f.role === "visitor" ? s.falaMinha : s.falaOrbi}>
              <div><Texto t={f.content} /></div>
              {itens.map((x) => <button key={x.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} onClick={() => abrir("item", x.id)}>{x.fotos[0] && <span className={s.bolinha}><Image src={x.fotos[0]} alt="" fill sizes="40px" /></span>}{x.titulo}<Ic n="avancar" t={16} /></button>)}
              {f.role === "agent" && /\[\[endereco\]\]/i.test(f.content) && d.endereco && <button type="button" className={s.pilula} onClick={() => abrir("rota")}><Ic n="mapa" t={20} />Como chegar</button>}
              {f.role === "agent" && (f.erro || /\[\[contato\]\]/i.test(f.content)) && d.whatsapp && <a className={s.pilula} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}.`)} target="_blank" rel="noopener noreferrer"><Ic n="whats" t={20} />Falar no WhatsApp</a>}
              {f.role === "agent" && d.reserva && /reserv/i.test(f.content) && <button type="button" className={s.pilula} onClick={() => ir("reservar")}><Ic n="reserva" t={20} />Reservar mesa</button>}
            </div>
          );
        })}
        {pensando && <div className={s.falaOrbi}><div className={s.pontos} role="status" aria-label="A Orbi está respondendo"><i /><i /><i /></div></div>}
        <div ref={fim} style={{ scrollMarginBottom: 100 }} />
      </div>
      <form className={s.rodape} onSubmit={(e) => { e.preventDefault(); enviar(texto); }}>
        <div className={s.busca} style={{ flex: 1 }}><input aria-label="Sua pergunta" placeholder="Escreva aqui..." value={texto} maxLength={500} onChange={(e) => setTexto(e.target.value)} enterKeyHint="send" autoComplete="off" /><button type="submit" className={`${s.redondo} ${s.preto}`} disabled={!texto.trim() || pensando} aria-label="Enviar"><Ic n="enviar" /></button></div>
      </form>
    </Folha>
  );
}
