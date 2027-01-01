"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AbrirEditor } from "@/components/mobile/EditarNoLugar";
import type { Rede } from "@/lib/redesSociais";
import { vimPeloOrbibox, type ClickKind } from "@/lib/track";
import { useArrastarOrdem } from "@/lib/useArrastarOrdem";
import { abrir, contar, fecharFolha, Folha, Ic, IcAcao, Img, ir, semAcento, useAjustes, zap, type Dados, type Item, type LinkMarca, type NomeIcone, type TagSalva } from "./base";
import s from "./vitrine.module.css";

/* ---------- tudo o que o Orbibox oferece, em uma lista só ---------- */
export type Acao = { id: string; nome: string; icone: NomeIcone; busca: string; url?: string; clique?: ClickKind; fazer?: () => void; foto?: string; rede?: Rede | null };
const DO_LINK: Record<LinkMarca["tipo"], { icone: NomeIcone; clique: ClickKind; busca: string }> = {
  link: { icone: "link", clique: "link", busca: "" }, site: { icone: "site", clique: "site", busca: "site loja" }, rede: { icone: "instagram", clique: "link", busca: "rede social" },
  fone: { icone: "telefone", clique: "ligar", busca: "ligar telefone" }, email: { icone: "email", clique: "email", busca: "email" }, avaliar: { icone: "estrela", clique: "link", busca: "avaliar google nota" },
};
/** Item com link próprio vai direto para o site da marca; os outros abrem a folha do item. */
export function abrirItem(i: Item) {
  if (i.externo) { contar("categoria", { contentItemId: i.id, targetUrl: i.externo }); window.open(i.externo, "_blank", "noopener"); return; }
  abrir("item", i.id);
}
/** Só entra o que o negócio tem ligado. Serve o botão flutuante, as tags, os atalhos e a busca. */
export function acoesDe(d: Dados): Acao[] {
  const umDelivery = d.delivery.length === 1 ? d.delivery[0] : null;
  const l: (Acao | false)[] = [
    !!d.reserva && { id: "reservar", nome: "Reservar mesa", icone: "reserva", busca: "reservar reserva mesa horario", fazer: () => ir("reservar") },
    !!d.agente && { id: "orbi", nome: `${d.agente} IA`, icone: "balao", busca: "ia chat pergunta duvida", fazer: () => abrir("orbi") },
    !!(d.urlWhatsapp || d.whatsapp) && { id: "whatsapp", nome: "WhatsApp", icone: "whats", busca: "whatsapp zap mensagem contato", clique: "whatsapp", url: d.urlWhatsapp ?? zap(d, vimPeloOrbibox(d.nome)) },
    d.temCardapio && { id: "cardapio", nome: "Cardápio", icone: "cardapio", busca: "cardapio menu pratos", fazer: () => ir("cardapio") },
    d.abaCatalogo && { id: "catalogo", nome: d.nomeCatalogo, icone: "sacola", busca: "catalogo produtos servicos", fazer: () => ir("catalogo") },
    d.delivery.length > 0 && { id: "delivery", nome: "Delivery", icone: "moto", busca: "delivery entrega ifood rappi pedir", ...(umDelivery ? { url: umDelivery.url, clique: `delivery_${umDelivery.id}` as ClickKind } : { fazer: () => abrir("delivery") }) },
    d.ofereceVouchers && { id: "voucher", nome: "Vouchers", icone: "oferta", busca: "voucher oferta desconto cortesia promocao", fazer: () => ir("vouchers") },
    !!d.fidelidade && { id: "fidelidade", nome: "Fidelidade", icone: "coroa", busca: "fidelidade clube pontos cartao", fazer: () => abrir("cartao") },
    !!d.gift && { id: "presente", nome: "Presentear", icone: "presente", busca: "presente presentear gift card vale", fazer: () => ir("presente") },
    d.enderecos.length > 0 && { id: "rota", nome: "Como chegar", icone: "mapa", busca: "endereco mapa como chegar rota waze estacionamento", clique: "link", fazer: () => abrir("rota") },
    { id: "avaliar", nome: "Avaliar", icone: "estrela", busca: "avaliar avaliacao nota estrela", fazer: () => abrir("avaliar") },
    { id: "novidades", nome: "Novidades", icone: "sino", busca: "novidades cadastro aniversario", fazer: () => abrir("cadastro") },
    d.materiais.length > 0 && { id: "materiais", nome: "Materiais", icone: "arquivo", busca: "materiais baixar guia pdf", fazer: () => abrir("materiais") },
    { id: "casa", nome: d.nomeSobre, icone: "casa", busca: "casa sobre historia horario pagamento", fazer: () => ir("casa") },
  ];
  return [...l.filter((a): a is Acao => !!a), ...d.links.map((x): Acao => ({ id: x.id, nome: x.nome, ...DO_LINK[x.tipo], busca: `${DO_LINK[x.tipo].busca} ${semAcento(x.nome)}`, url: x.url, rede: x.rede }))];
}
/** O que pode virar tag: as ações e também qualquer item do catálogo, com a foto dele. */
function opcoesDeTag(d: Dados): Acao[] {
  return [...acoesDe(d), ...d.itens.map((i): Acao => ({ id: `item:${i.id}`, nome: i.titulo, icone: d.mesa ? "cardapio" : "sacola", busca: "", foto: i.fotos[0], fazer: () => abrirItem(i) }))];
}
export function BotaoAcao({ a, className, cor, children, depois, ...resto }: { a: Acao; className?: string; cor?: string; children: ReactNode; depois?: () => void; role?: string; "aria-label"?: string }) {
  const clicou = () => { if (a.clique) contar(a.clique, a.url ? { targetUrl: a.url } : {}); depois?.(); };
  if (a.url) return <a {...resto} style={cor ? { background: cor } : undefined} className={className} href={a.url} {...(/^(tel|mailto):/i.test(a.url) ? {} : { target: "_blank", rel: "noopener noreferrer" })} onClick={clicou}>{children}</a>;
  return <button {...resto} type="button" style={cor ? { background: cor } : undefined} className={className} onClick={() => { clicou(); a.fazer?.(); }}>{children}</button>;
}

/* ---------- botão flutuante: quem cuida do Orbibox escolhe o que ele faz ---------- */
const MAX_FLUTUANTE = 5;
/** Padrão: reserva, conversa, WhatsApp, presente e mapa. Sobrando lugar, entra ligar e a loja. */
function flutuantePadrao(d: Dados): string[] {
  const tem = acoesDe(d);
  const fone = d.links.find((l) => l.tipo === "fone")?.id, site = d.links.find((l) => l.tipo === "site")?.id;
  const l = ["reservar", "orbi", "whatsapp", "presente", "rota"].filter((i) => tem.some((a) => a.id === i));
  for (const extra of [fone, site]) if (extra && l.length < 4) l.push(extra);
  return l;
}
function useFlutuante(d: Dados) {
  const { ajustes } = useAjustes();
  return useMemo(() => {
    const todas = acoesDe(d);
    const ids = (ajustes.flutuante ?? flutuantePadrao(d)).filter((i) => todas.some((a) => a.id === i)).slice(0, MAX_FLUTUANTE);
    return { todas, ids, acoes: ids.map((i) => todas.find((a) => a.id === i)!) };
  }, [d, ajustes.flutuante]);
}
export function Flutuante({ d }: { d: Dados }) {
  const { acoes } = useFlutuante(d);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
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
  if (acoes.length === 1) return <BotaoAcao a={acoes[0]} className={`${s.fab} ${s.roxo}`}><IcAcao a={acoes[0]} t={27} /><span className={s.soLeitor}>{acoes[0].nome}</span></BotaoAcao>;
  return (
    <div ref={caixa} style={{ position: "relative", flex: "none" }}>
      {aberto && <button type="button" className={s.fundoFab} aria-label="Fechar opções" tabIndex={-1} onClick={() => setAberto(false)} />}
      {aberto && (
        <div role="menu" aria-label="O que você quer fazer?" className={s.leque}>
          {acoes.map((a, n) => (
            <div key={a.id} role="none" style={{ animationDelay: `${(acoes.length - 1 - n) * 28}ms` }}>
              <BotaoAcao a={a} role="menuitem" className={s.opcao} depois={() => setAberto(false)}><span>{a.nome}</span><span className={s.opcaoIcone}><IcAcao a={a} /></span></BotaoAcao>
            </div>
          ))}
        </div>
      )}
      <button type="button" className={`${s.fab} ${s.roxo}`} aria-haspopup="menu" aria-expanded={aberto} aria-label={aberto ? "Fechar opções" : "O que você quer fazer?"} onClick={() => setAberto((v) => !v)}><span className={`${s.gira} ${aberto ? s.girado : ""}`}><Ic n="mais" t={28} /></span></button>
    </div>
  );
}
export function FolhaBotao({ d }: { d: Dados }) {
  const { todas, ids } = useFlutuante(d);
  const { salvar } = useAjustes();
  const alternar = (id: string) => salvar({ flutuante: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(0, MAX_FLUTUANTE) });
  return (
    <Folha rotulo="Botão flutuante">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div style={{ paddingRight: 56 }}>
          <h2 className={s.tituloFolha}>Botão flutuante</h2>
          <p className={s.apoio} style={{ marginTop: 6 }} aria-live="polite">{ids.length === 0 ? "Desligado." : ids.length === 1 ? "Abre direto no toque." : `Abre um menu com ${ids.length} opções.`}</p>
        </div>
        <div className={s.grade} role="group" aria-label={`Escolha até ${MAX_FLUTUANTE}`}>
          {todas.map((a) => {
            const n = ids.indexOf(a.id);
            return <button key={a.id} type="button" aria-pressed={n >= 0} disabled={n < 0 && ids.length >= MAX_FLUTUANTE} className={`${s.escolha} ${n >= 0 ? s.escolhaOn : ""}`} onClick={() => alternar(a.id)}><IcAcao a={a} /><span style={{ flex: 1, minWidth: 0 }}>{a.nome}</span>{n >= 0 && <b>{n + 1}</b>}</button>;
          })}
        </div>
        <p className={s.apoio}>Até {MAX_FLUTUANTE}, na ordem em que você tocar.</p>
      </div>
      <div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div>
    </Folha>
  );
}

/* ---------- tags da página inicial: compridas, com a cor que o dono escolher, nunca repetem o botão flutuante ---------- */
const SEM_COR = "#ffffff";
const CORES = [
  { hex: "linear-gradient(135deg, #9a52ee, #5f18ad)", nome: "Roxo degradê" }, { hex: SEM_COR, nome: "Sem cor" }, { hex: "#111111", nome: "Preto" },
  { hex: "#9b1b30", nome: "Cereja" }, { hex: "#1e5a43", nome: "Verde" }, { hex: "#1e4e8c", nome: "Azul" }, { hex: "#8a4b08", nome: "Âmbar" },
];
const corValida = (hex: string) => CORES.find((c) => c.hex === hex)?.hex ?? SEM_COR;
/** Começa com voucher e fidelidade, mais o que o negócio tem e não caberia em outro lugar (delivery, materiais, links próprios). */
export function useTags(d: Dados) {
  const { ajustes } = useAjustes();
  const { ids: flutuante } = useFlutuante(d);
  const padrao = useMemo(() => ["voucher", "fidelidade", "delivery", "materiais", ...d.links.filter((l) => l.tipo === "link").map((l) => l.id)].map((id): TagSalva => ({ id, cor: id === "voucher" ? CORES[0].hex : SEM_COR })), [d]);
  const opcoes = useMemo(() => opcoesDeTag(d), [d]);
  const tags = (ajustes.tags ?? padrao).flatMap((t) => { const a = opcoes.find((o) => o.id === t.id); return a && !flutuante.includes(t.id) ? [{ id: t.id, cor: corValida(t.cor), a }] : []; });
  const livres = opcoes.filter((o) => !flutuante.includes(o.id) && !tags.some((t) => t.id === o.id));
  return { tags, livres, padrao, flutuante };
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
        return <BotaoAcao key={id} a={a} cor={cor} className={`${s.tag} ${cor === SEM_COR ? s.tagClara : ""}`}><span className={s.tagIcone} style={{ position: "relative" }}>{a.foto ? <Img src={a.foto} alt="" sizes="48px" /> : <IcAcao a={a} t={24} />}</span><span className={s.tagTexto}><b className={sub ? undefined : s.tagDuas}>{a.nome}</b>{sub && <span>{sub}</span>}</span></BotaoAcao>;
      })}
    </div>
  );
}
export function FolhaTags({ d }: { d: Dados }) {
  const { tags, livres } = useTags(d);
  const { salvar: gravar } = useAjustes();
  const salvar = (l: TagSalva[]) => gravar({ tags: l.map(({ id, cor }) => ({ id, cor })) });
  const chaves = tags.map((t) => t.id);
  const arrastar = useArrastarOrdem(chaves, (l) => salvar(l.flatMap((id) => tags.filter((t) => t.id === id))), "tags");
  const subir = (n: number) => { const l = [...tags]; [l[n - 1], l[n]] = [l[n], l[n - 1]]; salvar(l); };
  const nomeCor = (hex: string) => CORES.find((c) => c.hex === hex)?.nome ?? "Sem cor";
  const proxima = (hex: string) => CORES[(CORES.findIndex((c) => c.hex === hex) + 1) % CORES.length].hex;
  return (
    <Folha rotulo="Tags da página inicial">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div style={{ paddingRight: 56 }}><h2 className={s.tituloFolha}>Tags de destaque</h2><p className={s.apoio} style={{ marginTop: 6 }}>Toque na cor para trocar. Segure e arraste para ordenar.</p></div>
        {tags.length > 0 && <ul className={s.ordem}>
          {arrastar.ordenar(tags, (t) => t.id).map((t, n) => (
            <li key={t.id} {...arrastar.alvo(t.id)} {...arrastar.alca(t.id)} className={arrastar.arrastando === t.id ? s.levantado : ""}>
              <span style={{ color: "#8a8a8a", display: "flex" }}><Ic n="alca" t={20} /></span>
              <button type="button" data-sem-arrastar className={`${s.corTag} ${t.cor === SEM_COR ? s.corClara : ""}`} style={{ background: t.cor }} aria-label={`Cor de ${t.a.nome}: ${nomeCor(t.cor)}. Trocar`} onClick={() => salvar(tags.map((x) => x.id === t.id ? { ...x, cor: proxima(x.cor) } : x))}><IcAcao a={t.a} t={20} /></button>
              <span className={s.ordemNome}>{t.a.nome}</span>
              <button type="button" data-sem-arrastar className={s.mini} disabled={n === 0} aria-label={`Subir ${t.a.nome}`} onClick={() => subir(n)}><Ic n="subir" t={18} /></button>
              <button type="button" data-sem-arrastar className={s.mini} aria-label={`Tirar ${t.a.nome}`} onClick={() => salvar(tags.filter((x) => x.id !== t.id))}><Ic n="fechar" t={18} /></button>
            </li>
          ))}
        </ul>}
        {livres.length > 0 && <div><h3 className={s.h3}>Adicionar</h3><div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{livres.slice(0, 60).map((a) => <button key={a.id} type="button" className={`${s.pilula} ${s.pilulaFoto}`} style={{ maxWidth: "100%" }} aria-label={`Adicionar ${a.nome}`} onClick={() => salvar([...tags, { id: a.id, cor: a.id === "voucher" ? CORES[0].hex : SEM_COR }])}><span className={`${s.bolinha} ${s.bolinhaIcone}`}>{a.foto ? <Img src={a.foto} alt="" sizes="40px" /> : <IcAcao a={a} t={20} />}</span><span className={s.ordemNome}>{a.nome}</span><Ic n="mais" t={16} /></button>)}</div></div>}
        <p className={s.apoio}>O que já está no botão flutuante não aparece aqui, para não repetir.</p>
        <button type="button" className={s.link} style={{ alignSelf: "center" }} onClick={() => gravar({ tags: null })}>Voltar ao padrão</button>
      </div>
      <div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div>
    </Folha>
  );
}

/* ---------- edição: só o dono vê ---------- */
export function FolhaPrincipal({ d, atual }: { d: Dados; atual: string | null }) {
  const { salvar } = useAjustes();
  return (
    <Folha rotulo="Foto principal">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <div style={{ paddingRight: 56 }}><h2 className={s.tituloFolha}>Foto principal</h2><p className={s.apoio} style={{ marginTop: 6 }}>É o item grande da página inicial.</p></div>
        <div style={{ display: "grid", gap: 8 }} role="radiogroup" aria-label="Item principal">
          {d.itens.filter((i) => i.fotos[0]).map((i) => <button key={i.id} type="button" role="radio" aria-checked={atual === i.id} className={`${s.escolha} ${atual === i.id ? s.escolhaOn : ""}`} style={{ paddingLeft: 8 }} onClick={() => salvar({ principal: i.id })}><span className={s.bolinha} style={{ width: 44, height: 44 }}><Img src={i.fotos[0]} alt="" sizes="44px" /></span><span style={{ flex: 1, minWidth: 0 }}>{i.titulo}</span>{atual === i.id && <Ic n="certo" t={20} />}</button>)}
        </div>
      </div>
      <div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div>
    </Folha>
  );
}
function LinhaEditar({ icone, nome, sub, onClick, href, painel }: { icone: NomeIcone; nome: string; sub?: string; onClick?: () => void; href?: string; painel?: string }) {
  const miolo = <><span className={s.icCinza}><Ic n={icone} /></span><span style={{ flex: 1, lineHeight: 1.3 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{nome}</span>{sub && <span style={{ fontSize: 14, color: "var(--suave)" }}>{sub}</span>}</span><Ic n="avancar" t={20} /></>;
  const cls = `${s.card} ${s.toque} ${s.linha}`;
  if (painel) return <AbrirEditor href={painel} rotulo={nome} className={cls}>{miolo}</AbrirEditor>;
  return href ? <a href={href} className={cls}>{miolo}</a> : <button type="button" className={cls} onClick={onClick}>{miolo}</button>;
}
export function FolhaEditar({ d }: { d: Dados }) {
  return (
    <Folha rotulo="Editar a página">
      <div className={s.painelCorpo} style={{ paddingTop: 28, gap: 10 }}>
        <div style={{ paddingRight: 56, marginBottom: 6 }}><h2 className={s.tituloFolha}>Editar a página</h2><p className={s.apoio} style={{ marginTop: 6 }}>O que você muda aqui já vale para os clientes.</p></div>
        <LinhaEditar icone="alca" nome="Tags de destaque" sub="Quais, em que ordem e de que cor" onClick={() => abrir("tags")} />
        <LinhaEditar icone="mais" nome="Botão flutuante" sub="O que ele abre" onClick={() => abrir("botao")} />
        {d.itens.some((i) => i.fotos[0]) && <LinhaEditar icone="estrela" nome="Foto principal" sub="O item grande do início" onClick={() => abrir("principal")} />}
        <LinhaEditar icone="sacola" nome="Catálogo" sub="Itens, fotos e preços" painel="/admin/vitrine" />
        {d.temCardapio && <LinhaEditar icone="cardapio" nome="Cardápio" painel="/admin/cardapio" />}
        <LinhaEditar icone="oferta" nome="Vouchers" painel="/admin/vouchers" />
        {d.reserva && <LinhaEditar icone="reserva" nome="Reservas" painel="/admin/reservas" />}
        {d.gift && <LinhaEditar icone="presente" nome="Gift card" painel="/admin/gift" />}
        <LinhaEditar icone="ajuste" nome="Nome, logo, botões e ordem" sub="Abre o editor completo" href={`/${d.slug}?editar=1`} />
      </div>
    </Folha>
  );
}
