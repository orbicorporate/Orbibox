"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { avisarErroSalvar } from "@/components/ui/AvisoSalvar";
import { LogoRedonda } from "@/components/ui/LogoRedonda";
import { ClubeBloco, SugestaoFa } from "@/components/clube/Clube";
import { NudgeLead } from "@/components/mobile/NudgeLead";
import { definirNegocioDaPagina } from "@/components/mobile/EditarNoLugar";
import type { Eu, Resumo } from "@/lib/clube";
import { assinarInteresse, marcarInteresse, temInteresse } from "@/lib/interesse";
import { precoDoItem } from "@/lib/lista";
import { createClient } from "@/lib/supabase/client";
import { desligarRastreio } from "@/lib/track";
import { abrirItem, acoesDe, BotaoAcao, FolhaBotao, FolhaTags, Flutuante, Tags, type Acao } from "./acoes";
import { abrir, AjustesCtx, assinar, Brilho, CardFoto, CardProduto, Ic, IcAcao, identificar, Img, ir, irCategoria, LinhaItem, reais, rota, semAcento, useAjustes, type Ajustes, type Dados, type Item, type NomeIcone } from "./base";
import { FolhaOrbi, useConversa } from "./conversa";
import { Editavel, FolhaBotoes, FolhaDestaques, FolhaEditar, FolhaHorario, FolhaMarca, FolhaSobre, FolhaTituloCatalogo, Lapis } from "./edicao";
import { Cardapio, Catalogo, Presente, Reservar } from "./fluxos";
import { Atalhos, Casa, ClubeCtx, FolhaAvaliar, FolhaCadastro, FolhaCartao, FolhaDelivery, FolhaItem, FolhaMateriais, FolhaMeuVoucher, FolhaRota, FolhaVoucher, Rodape, useCompartilhar, Vouchers } from "./telas";
import s from "./vitrine.module.css";

const AVALIA_SESSAO: Record<string, string> = { catalogo: "comprar", cardapio: "cardapio", vouchers: "cupom", casa: "conhecer", presente: "presentear", reservar: "reserva", orbi: "duvida", delivery: "delivery", materiais: "materiais" };

/** De onde a pessoa veio: o utm_source do link ou o site de origem. */
function origemDaVisita(): string {
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  if (utm) return utm.toLowerCase();
  if (!document.referrer) return "direto";
  try {
    const h = new URL(document.referrer).hostname.replace(/^www\./, "");
    const conhecidas: [RegExp, string][] = [[/instagram/, "instagram"], [/google/, "google"], [/facebook|fb\./, "facebook"], [/tiktok/, "tiktok"], [/youtube/, "youtube"], [/wa\.me|whatsapp/, "whatsapp"], [/^t\.co$|twitter|^x\.com$/, "twitter/x"], [/linkedin/, "linkedin"]];
    return conhecidas.find(([re]) => re.test(h))?.[1] ?? (h === window.location.hostname.replace(/^www\./, "") ? "direto" : h);
  } catch { return "direto"; }
}
/** Registra a visita (menos a do dono e a prévia do painel) e limpa utm e afins do endereço. */
function useVisita(d: Dados, conta: boolean) {
  const [sessao, setSessao] = useState<string | null>(null);
  useEffect(() => {
    identificar(d.id, null);
    if (!conta) { desligarRastreio(); return; }
    const source = origemDaVisita();
    try {
      const u = new URL(window.location.href);
      const sujos = Array.from(u.searchParams.keys()).filter((k) => /^(utm_|fbclid|igshid|gclid|gbraid|wbraid|ttclid|msclkid|mc_)/i.test(k));
      sujos.forEach((k) => u.searchParams.delete(k));
      if (sujos.length) window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    } catch { /* ignora */ }
    const ua = navigator.userAgent;
    void createClient().from("visitor_sessions").insert({ business_id: d.id, source, device: /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "celular" : "computador", referrer: document.referrer || null }).select("id").single().then(({ data }) => { if (data) { identificar(d.id, data.id); setSessao(data.id); } });
  }, [d.id, conta]);
  return sessao;
}

export function Vitrine({ d, inicial, dono, previa, editar = false, rascunho = null }: { d: Dados; inicial: string; dono: boolean; previa: boolean; /** Já abre com os lápis (link do painel). */ editar?: boolean; rascunho?: string | null }) {
  const atual = useSyncExternalStore(assinar, rota, () => inicial);
  const [pedida, tipo, bruto = ""] = atual.split("/");
  let id = bruto;
  try { id = decodeURIComponent(bruto); } catch { /* endereço quebrado: usa como veio */ }
  const edita = dono && !previa;

  /* escolhas do dono: mudam na hora e ficam salvas no negócio */
  const [ajustes, setAjustes] = useState<Ajustes>(d.ajustes);
  const doServidor = JSON.stringify(d.ajustes);
  const [vistos, setVistos] = useState(doServidor);
  if (vistos !== doServidor) { setVistos(doServidor); setAjustes(d.ajustes); }
  const salvar = useCallback(async (a: Partial<Ajustes>) => {
    if (!edita) return;
    setAjustes((x) => ({ ...x, ...a }));
    const sb = createClient() as unknown as { from: (t: string) => { select: (c: string) => { eq: (c: string, v: string) => { maybeSingle: () => PromiseLike<{ data: { vitrine?: Record<string, unknown> | null } | null; error: unknown }> } }; update: (v: unknown) => { eq: (c: string, v: string) => { select: (c: string) => PromiseLike<{ data: unknown[] | null; error: unknown }> } } } };
    // Lê antes de gravar para não apagar o que outra aba (ou o painel) salvou.
    const { data, error } = await sb.from("businesses").select("vitrine").eq("id", d.id).maybeSingle();
    const r = error ? { error, data: null } : await sb.from("businesses").update({ vitrine: { ...(data?.vitrine ?? {}), ...a } }).eq("id", d.id).select("id");
    if (r.error || !r.data?.length) avisarErroSalvar();
  }, [d.id, edita]);
  const [lapis, setLapis] = useState(editar);
  const editando = edita && lapis;
  const ctxAjustes = useMemo(() => ({ ajustes, dono: edita, editando, salvar }), [ajustes, edita, editando, salvar]);

  // Endereço de tela que não existe (ou de recurso desligado) cai no início.
  const voucher = tipo === "voucher" ? d.vouchers.find((v) => v.id === id) : undefined;
  const existe: Record<string, boolean> = { cardapio: d.temCardapio, catalogo: d.itens.length > 0, vouchers: d.ofereceVouchers || !!voucher, casa: true, reservar: !!d.reserva, presente: !!d.gift };
  const tela = existe[pedida] ? pedida : "";
  const abas: { id: string; nome: string; icone: NomeIcone; on: boolean }[] = [
    { id: "", nome: "Início", icone: "inicio", on: true },
    { id: "cardapio", nome: "Cardápio", icone: "cardapio", on: d.temCardapio },
    { id: "catalogo", nome: d.nomeCatalogo, icone: "sacola", on: d.abaCatalogo },
    { id: "vouchers", nome: "Vouchers", icone: "oferta", on: d.ofereceVouchers },
    { id: "casa", nome: d.nomeSobre, icone: d.mesa ? "casa" : "coracao", on: true },
  ];
  const ligadas = abas.filter((a) => a.on);

  const sessao = useVisita(d, !dono && !previa);
  useEffect(() => {
    const qual = AVALIA_SESSAO[tipo && AVALIA_SESSAO[tipo] ? tipo : tela];
    if (sessao && qual) void createClient().from("visitor_sessions").update({ intent: qual }).eq("id", sessao).then(() => {});
    if (qual === "comprar") marcarInteresse();
  }, [sessao, tela, tipo]);
  // O painel tem que editar o negócio desta página, não o último que ficou aberto na conta.
  useEffect(() => {
    if (!dono) return;
    definirNegocioDaPagina(d.id);
    return () => definirNegocioDaPagina(null);
  }, [dono, d.id]);

  const [motivo, setMotivo] = useState<string | null>(null);
  const reservar = (m: string | null) => { setMotivo(m); ir("reservar"); };
  // A conversa fica aqui em cima: abrir um item no meio do papo e voltar não apaga nada.
  const conversa = useConversa(d);
  const perguntar = (t: string) => { if (!d.agente) return; abrir("orbi"); if (t) conversa.perguntar(t); };

  const [clube, setClube] = useState<{ resumo: Resumo; eu: Eu } | null>(null);
  const aoClube = useCallback((resumo: Resumo, eu: Eu) => setClube({ resumo, eu }), []);
  const ctxClube = useMemo(() => ({ eu: clube?.eu ?? null, resumo: clube?.resumo ?? null, dono }), [clube, dono]);
  const interessado = useSyncExternalStore(assinarInteresse, temInteresse, () => false);

  const prato = tipo === "prato" ? d.secoes.flatMap((x) => x.pratos).find((p) => p.id === id) : undefined;
  const [idPai, idOpcao] = tipo === "opcao" ? id.split("~") : [];
  const pai = idPai ? d.itens.find((i) => i.id === idPai) : undefined;
  const opcao = pai?.lista?.itens.find((x) => x.id === idOpcao);
  const item: Item | undefined = opcao ? { id: opcao.id, titulo: opcao.nome, descricao: opcao.descricao, preco: opcao.preco, precoTexto: precoDoItem(opcao.preco), fotos: opcao.fotos } : tipo === "item" ? d.itens.find((i) => i.id === id)
    : prato ? { id: prato.id, titulo: prato.nome, descricao: prato.descricao, preco: prato.preco, precoTexto: prato.preco != null ? reais(prato.preco) : null, fotos: prato.foto ? [prato.foto] : [] } : undefined;
  const fluxo = tela === "reservar" || tela === "presente";
  const limpo = !tipo || tipo === "cat";
  const principal = principalDe(d, ajustes.principal);

  return (
    <AjustesCtx.Provider value={ctxAjustes}><ClubeCtx.Provider value={ctxClube}>
      <div className={s.palco}>
        <main className={s.coluna}>
          {edita && !fluxo && <div className={s.barraDono}>
            <button type="button" aria-pressed={editando} className={`${s.pilula} ${s.pilulaOn}`} onClick={() => setLapis((v) => !v)}><Ic n={editando ? "certo" : "lapis"} t={18} />{editando ? "Pronto" : "Editar"}</button>
            {editando && <button type="button" className={s.pilula} onClick={() => abrir("editar")}>Tudo</button>}
            <Link className={s.pilula} href="/admin">Painel</Link>
            {!editando && <Link className={s.pilula} href="/admin/suporte">Ajuda</Link>}
          </div>}
          {rascunho && <p className={s.avisoRascunho}>Item em rascunho: só você está vendo.</p>}
          {tela === "cardapio" ? <Cardapio d={d} />
            : tela === "catalogo" ? <Catalogo d={d} categoria={tipo === "cat" ? id : null} />
            : tela === "vouchers" ? <Vouchers d={d} />
            : tela === "casa" ? <Casa d={d} />
            : tela === "presente" && d.gift ? <Presente d={d} gift={d.gift} />
            : tela === "reservar" && d.reserva ? <Reservar d={d} cfg={d.reserva} motivo={motivo} tirarMotivo={() => setMotivo(null)} />
            : <Inicio d={d} principal={principal} perguntar={perguntar} />}
        </main>
        <div className={s.doca}>
          <nav className={s.nav} aria-label="Menu" style={{ gridTemplateColumns: `repeat(${ligadas.length}, minmax(0, 1fr))` }}>
            {ligadas.map((a) => <button key={a.id} type="button" onClick={() => ir(a.id)} aria-current={tela === a.id ? "page" : undefined} className={`${s.aba} ${tela === a.id ? s.abaOn : ""}`}><Ic n={a.icone} /><span>{a.nome}</span></button>)}
          </nav>
          {/* Reservar e Presente têm o próprio botão principal, então o flutuante sai da frente. */}
          {!fluxo && <Flutuante d={d} />}
          {!fluxo && <Lapis rotulo="Editar o botão flutuante" onClick={() => abrir("botao")} className={s.lapisFab} />}
        </div>
        {item && <FolhaItem key={item.id} d={d} item={item} prato={!!prato} pai={opcao ? pai : undefined} reservar={reservar} />}
        {voucher && <FolhaVoucher key={voucher.id} d={d} v={voucher} reservar={reservar} />}
        {tipo === "meu" && <FolhaMeuVoucher d={d} codigo={id} reservar={reservar} />}
        {tipo === "orbi" && d.agente && <FolhaOrbi d={d} c={conversa} inicio={id && id !== "1" ? id : ""} />}
        {tipo === "rota" && d.enderecos.length > 0 && <FolhaRota key={id} d={d} id={id} />}
        {tipo === "avaliar" && <FolhaAvaliar d={d} />}
        {tipo === "cadastro" && <FolhaCadastro d={d} />}
        {tipo === "cartao" && d.fidelidade && <FolhaCartao d={d} f={d.fidelidade} />}
        {tipo === "delivery" && d.delivery.length > 0 && <FolhaDelivery d={d} />}
        {tipo === "materiais" && d.materiais.length > 0 && <FolhaMateriais d={d} />}
        {edita && tipo === "editar" && <FolhaEditar d={d} />}
        {edita && tipo === "tags" && <FolhaTags d={d} />}
        {edita && tipo === "botao" && <FolhaBotao d={d} />}
        {edita && tipo === "marca" && <FolhaMarca d={d} />}
        {edita && tipo === "titulocat" && <FolhaTituloCatalogo d={d} />}
        {edita && tipo === "destaques" && <FolhaDestaques d={d} atual={[...new Set([principal?.id ?? "", ...d.pilulas, ...(ajustes.inicio ?? d.home)])].filter(Boolean)} />}
        {edita && d.edicao && tipo === "botoes" && <FolhaBotoes d={d} e={d.edicao} />}
        {edita && d.edicao && tipo === "horario" && <FolhaHorario e={d.edicao} />}
        {edita && d.edicao && tipo === "sobre" && <FolhaSobre key={id} d={d} e={d.edicao} parte={id} />}

        {/* Fãs, login e avaliação: as mesmas folhas do resto do Orbibox, sem os botões antigos. */}
        <ClubeBloco businessId={d.id} slug={d.slug} nome={d.nome} logoUrl={d.logo} isOwner={dono} discreto={aoClube} />
        {!dono && !previa && !fluxo && limpo && tela === "" && <SugestaoFa businessId={d.id} slug={d.slug} nome={d.nome} ativo={interessado} />}
        {!dono && !previa && !fluxo && limpo && tela !== "" && <NudgeLead businessId={d.id} businessName={d.nome} sessionId={sessao} modo="navegacao" />}
      </div>
    </ClubeCtx.Provider></AjustesCtx.Provider>
  );
}

/** O item grande: o que o dono escolheu, senão o primeiro destaque com foto. */
function principalDe(d: Dados, escolhido: string | null): Item | null {
  const itens = [escolhido, ...d.home].map((id) => d.itens.find((i) => i.id === id)).filter((i): i is Item => !!i?.fotos[0]);
  return itens[0] ?? null;
}
/** Título do início com a palavra que importa em destaque. */
function Chamada({ d }: { d: Dados }) {
  const t = d.pergunta ?? (d.reserva ? "O que vamos celebrar hoje?" : d.mesa ? "Com fome de quê hoje?" : "O que você procura hoje?");
  const palavras = t.split(" ");
  const forte = d.pergunta || !/celebrar|fome|procura/.test(t) ? palavras.reduce((m, p, n) => (!/^(hoje|você|vocês)\W*$/i.test(p) && p.replace(/\W/g, "").length > 3 ? n : m), palavras.length - 1) : palavras.findIndex((p) => /celebrar|fome|procura/.test(p));
  return <h1 className={s.h1}>{palavras.map((p, n) => <span key={n}>{n > 0 && " "}{n === forte ? <b>{p}</b> : p}</span>)}</h1>;
}

function Inicio({ d, principal, perguntar }: { d: Dados; principal: Item | null; perguntar: (t: string) => void }) {
  const [busca, setBusca] = useState("");
  const { copiado, compartilhar } = useCompartilhar();
  const { editando } = useAjustes();
  const acoes = useMemo(() => acoesDe(d), [d]);
  const categorias = d.abaCatalogo ? d.catalogo.filter((g) => g.nome) : [];
  const resto = d.home.filter((id) => id !== principal?.id);
  // Pílula de categoria só quando agrupa de verdade e o dono não pôs as categorias como cartões (não repete).
  const comCategorias = categorias.length > 1 && d.itens.length >= categorias.length * 2 && resto.filter((id) => id.startsWith("cat:")).length < 2;
  // Sem categorias para mostrar, os primeiros itens viram pílulas e o resto, cartões.
  const idsPilulas = comCategorias || resto.some((id) => id.startsWith("cat:")) ? [] : d.pilulas.length ? d.pilulas.filter((i) => i !== principal?.id) : resto.length > 5 ? resto.slice(0, 4) : [];
  const pilulas = idsPilulas.map((id) => d.itens.find((i) => i.id === id)).filter((i): i is Item => !!i);
  const cartoes = resto.filter((id) => !idsPilulas.includes(id));
  const itensCartao = cartoes.map((id) => d.itens.find((i) => i.id === id)).filter((i): i is Item => !!i);
  const catsCartao = cartoes.filter((id) => id.startsWith("cat:")).map((id) => d.catalogo.find((g) => g.nome === id.slice(4))).filter((g) => !!g);
  const fotoDe = (ids: string[]) => ids.map((id) => d.itens.find((i) => i.id === id)?.fotos[0]).find(Boolean) ?? null;
  const comFoto = itensCartao.filter((i) => i.fotos[0]), semFoto = itensCartao.filter((i) => !i.fotos[0]);
  const faltam = d.abaCatalogo && d.itens.length > d.home.length;

  const q = semAcento(busca.trim());
  const resultados = useMemo(() => {
    if (q.length < 2) return [];
    type R = { chave: string; nome: string; sub: string | null; foto: string | null; acao: Acao };
    const r: R[] = acoes.filter((a) => a.id !== "orbi" && a.busca.split(" ").some((p) => p && p.startsWith(q.split(" ")[0]))).slice(0, 2).map((a) => ({ chave: a.id, nome: a.nome, sub: null, foto: null, acao: a }));
    const icone: NomeIcone = d.mesa ? "cardapio" : "sacola";
    const nova = (id: string, nome: string, fazer: () => void): Acao => ({ id, nome, icone, busca: "", fazer });
    const achados: (R & { peso: number })[] = [];
    for (const i of d.itens) {
      const noNome = semAcento(i.titulo).includes(q);
      if (noNome || semAcento(`${i.descricao ?? ""} ${i.categoria ?? ""}`).includes(q)) achados.push({ chave: i.id, nome: i.titulo, sub: i.precoTexto ?? i.categoria ?? null, foto: i.fotos[0] ?? null, acao: nova(i.id, i.titulo, () => abrirItem(i)), peso: noNome ? 0 : 1 });
    }
    for (const x of d.secoes) for (const p of x.pratos) { const noNome = semAcento(p.nome).includes(q); if (noNome || semAcento(`${p.descricao ?? ""} ${x.nome}`).includes(q)) achados.push({ chave: p.id, nome: p.nome, sub: x.nome, foto: p.foto, acao: nova(p.id, p.nome, () => abrir("prato", p.id)), peso: noNome ? 0 : 1 }); }
    // Opções de dentro dos itens (leitão, chopp...), sem repetir o que o cardápio já achou.
    for (const i of d.itens) for (const x of i.lista?.itens ?? []) { const noNome = semAcento(x.nome).includes(q); if ((noNome || semAcento(x.descricao ?? "").includes(q)) && !achados.some((y) => semAcento(y.nome) === semAcento(x.nome))) achados.push({ chave: `${i.id}~${x.id}`, nome: x.nome, sub: i.titulo, foto: x.fotos[0] ?? null, acao: nova(`${i.id}~${x.id}`, x.nome, () => abrir("opcao", `${i.id}~${x.id}`)), peso: noNome ? 0 : 1 }); }
    return [...r, ...achados.sort((a, b) => a.peso - b.peso)].slice(0, 6);
  }, [q, d, acoes]);
  const enviar = () => { const t = busca.trim(); if (!d.agente) return; setBusca(""); perguntar(t); };

  return (
    <div className={s.tela}>
      <header style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {d.logo && <LogoRedonda src={d.logo} className={s.logo48} />}
        <button type="button" style={{ flex: 1, lineHeight: 1.3, minWidth: 0, minHeight: 48 }} onClick={() => ir("casa")}>
          <span className={s.ordemNome} style={{ display: "block", fontSize: 17, fontWeight: 700 }}>{d.nome}</span>
          {(copiado || d.horario || d.frase) && <span style={{ fontSize: 13, color: "var(--suave)", display: "flex", alignItems: "center", gap: 6 }}>{d.horario && !copiado && <span style={{ width: 7, height: 7, borderRadius: "50%", flex: "none", background: d.horario.aberto ? "#17864a" : "#9a9a9a" }} />}<span className={s.ordemNome} style={{ fontSize: 13, fontWeight: 400 }}>{copiado ? "Link copiado" : d.horario?.texto ?? d.frase}</span></span>}
        </button>
        {editando ? <Lapis rotulo="Editar nome, logo e frase" onClick={() => abrir("marca")} /> : <button type="button" className={s.redondo} aria-label="Compartilhar" onClick={() => compartilhar(d.nome, `/${d.slug}`)}><Ic n={copiado ? "certo" : "compartilhar"} /></button>}
      </header>

      <Chamada d={d} />

      {(d.agente || d.itens.length > 0) && <form className={s.busca} role="search" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
        <span style={{ color: "var(--suave)", display: "flex" }}><Ic n="lupa" t={20} /></span>
        <input aria-label={d.agente ? "Buscar ou perguntar" : "Buscar"} placeholder={d.agente ? "Busque ou pergunte" : "Buscar"} value={busca} maxLength={200} onChange={(e) => setBusca(e.target.value)} enterKeyHint="search" autoComplete="off" />
        {d.agente && <button type="submit" className={s.botaoEscuro}><Brilho />{d.agente} IA</button>}
      </form>}

      {q.length >= 2 && (
        <div className={s.resultados}>
          {resultados.map((r) => (
            <BotaoAcao key={r.chave} a={r.acao} className={s.resultado}>
              <span className={`${s.bolinha} ${s.bolinhaIcone}`} style={{ width: 44, height: 44 }}>{r.foto ? <Img src={r.foto} alt="" sizes="44px" /> : <IcAcao a={r.acao} t={20} />}</span>
              <span style={{ flex: 1, minWidth: 0, lineHeight: 1.25 }}><span style={{ display: "block", fontSize: 15, fontWeight: 600 }}>{r.nome}</span>{r.sub && <span style={{ fontSize: 13, color: "var(--suave)" }}>{r.sub}</span>}</span>
              <Ic n="avancar" t={18} />
            </BotaoAcao>
          ))}
          {d.agente ? <button type="button" className={s.resultado} onClick={enviar}>
            <span className={`${s.bolinha} ${s.bolinhaIcone} ${s.preto}`} style={{ width: 44, height: 44 }}><Brilho /></span>
            <span className={s.ordemNome}>Perguntar “{busca.trim()}” para {d.agente}</span>
            <Ic n="avancar" t={18} />
          </button> : resultados.length === 0 && <p className={s.apoio} style={{ padding: 14 }}>Nada encontrado.</p>}
        </div>
      )}

      <Editavel rotulo="Editar as tags" onClick={() => abrir("tags")}><Tags d={d} /></Editavel>

      {principal && <Editavel rotulo={`Editar ${principal.titulo}`} painel={`/admin/vitrine/pagina/${principal.id}`}>{d.nomeNaFoto ? (
        <button type="button" className={`${s.foto} ${s.sombra} ${s.toque}`} style={{ height: 330, borderRadius: 36 }} onClick={() => abrirItem(principal)}>
          <Img src={principal.fotos[0]} alt="" sizes="440px" prioridade />
          <span className={s.sobre} style={{ right: 84, bottom: 20 }}>
            <span className={s.duasLinhas} style={{ fontSize: 28, lineHeight: 1.15, fontWeight: 700, letterSpacing: "-.02em" }}>{principal.titulo}</span>
            {principal.descricao && <span className={s.duasLinhas} style={{ fontSize: 14, lineHeight: 1.4, marginTop: 4 }}>{principal.descricao}</span>}
          </span>
          <span className={s.redondo} style={{ position: "absolute", zIndex: 1, right: 18, bottom: 20, color: "#111" }}><Ic n="avancar" /></span>
        </button>
      ) : (
        <button type="button" className={`${s.produto} ${s.toque}`} style={{ borderRadius: 36 }} onClick={() => abrirItem(principal)}>
          <span className={s.produtoFoto} style={{ aspectRatio: "1.25" }}><Img src={principal.fotos[0]} alt="" sizes="440px" prioridade /></span>
          <span style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 18px 18px 22px", width: "100%", boxSizing: "border-box" }}>
            <span style={{ flex: 1, minWidth: 0 }}><span className={s.duasLinhas} style={{ fontSize: 24, lineHeight: 1.15, fontWeight: 700, letterSpacing: "-.02em" }}>{principal.titulo}</span>{(principal.precoTexto || principal.descricao) && <span className={s.duasLinhas} style={{ fontSize: 14, lineHeight: 1.4, marginTop: 4, color: "var(--suave)" }}>{principal.precoTexto ?? principal.descricao}</span>}</span>
            <span className={`${s.redondo} ${s.pilulaCinza}`}><Ic n="avancar" /></span>
          </span>
        </button>
      )}</Editavel>}

      {comCategorias && <div className={s.pilulas}>{categorias.map((g) => { const f = fotoDe(g.ids); return <button key={g.nome} type="button" className={`${s.pilula} ${f ? s.pilulaFoto : ""}`} onClick={() => irCategoria(g.nome)}>{f && <span className={s.bolinha}><Img src={f} alt="" sizes="40px" /></span>}{g.nome}</button>; })}</div>}
      {pilulas.length > 0 && <div className={s.pilulas}>{pilulas.map((i) => <button key={i.id} type="button" className={`${s.pilula} ${i.fotos[0] ? s.pilulaFoto : ""}`} onClick={() => abrirItem(i)}>{i.fotos[0] && <span className={s.bolinha}><Img src={i.fotos[0]} alt="" sizes="40px" /></span>}{i.titulo.length > 18 ? i.titulo.split(" ")[0] : i.titulo}</button>)}</div>}

      {(itensCartao.length > 0 || catsCartao.length > 0) && (
        <section>
          <div className={s.linhaTitulo} style={{ marginBottom: 12 }}><h2 className={s.h2}>{d.reserva && !comCategorias ? "Para celebrar" : "Destaques"}</h2>{faltam && <button type="button" className={s.link} onClick={() => ir("catalogo")}>Ver tudo</button>}<Lapis rotulo="Editar os destaques" onClick={() => abrir("destaques")} /></div>
          <div className={s.grade}>
            {catsCartao.map((g) => <CardFoto key={g.nome} nome={g.nome} sub={`${g.ids.length} ${g.ids.length === 1 ? "item" : "itens"}`} foto={fotoDe(g.ids)} onClick={() => irCategoria(g.nome)} />)}
            {comFoto.map((i, n) => {
              const sub = i.precoTexto ?? null;
              const largo = d.nomeNaFoto && (comFoto.length + catsCartao.length) % 2 === 1 && n === 0;
              return d.nomeNaFoto ? <CardFoto key={i.id} nome={i.titulo} sub={sub} foto={i.fotos[0]} largo={largo} onClick={() => abrirItem(i)} /> : <CardProduto key={i.id} nome={i.titulo} sub={sub} foto={i.fotos[0]} onClick={() => abrirItem(i)} />;
            })}
            {semFoto.map((i) => <LinhaItem key={i.id} nome={i.titulo} texto={i.descricao} sub={i.precoTexto} onClick={() => abrirItem(i)} />)}
          </div>
        </section>
      )}
      {faltam && <button type="button" className={s.botaoEscuro} style={{ minHeight: 56, borderRadius: 28 }} onClick={() => ir("catalogo")}>Ver todos os {d.itens.length}</button>}
      {d.itens.length < 3 && <Atalhos d={d} />}

      <Rodape d={d} />
    </div>
  );
}
