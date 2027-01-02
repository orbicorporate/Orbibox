"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { AbrirEditor } from "@/components/mobile/EditarNoLugar";
import { avisarErroSalvar } from "@/components/ui/AvisoSalvar";
import { createClient } from "@/lib/supabase/client";
import { useArrastarOrdem } from "@/lib/useArrastarOrdem";
import { SobreEditorSheet, type SobreParte } from "../SobreEditorSheet";
import { abrir, fecharEAtualizar, fecharFolha, Folha, Ic, Img, semAcento, useAjustes, type CaixaEdicao, type Dados, type Edicao, type JanelaHorario, type NomeIcone } from "./base";
import s from "./vitrine.module.css";

/** Grava no negócio ou num botão dele. Sem linha de volta, o banco recusou: avisa. */
async function gravar(tabela: "businesses" | "smart_boxes", id: string, patch: Record<string, unknown>): Promise<boolean> {
  const { data, error } = await createClient().from(tabela).update(patch as never).eq("id", id).select("id");
  if (error || !data?.length) { avisarErroSalvar(); return false; }
  return true;
}

/* ---------- lápis: aparece em cada parte da página quando o dono está editando ---------- */
export function Lapis({ rotulo, painel, onClick, className }: { rotulo: string; painel?: string; onClick?: () => void; className?: string }) {
  const { editando } = useAjustes();
  if (!editando) return null;
  const cls = `${s.lapis} ${className ?? ""}`, miolo = <Ic n="lapis" t={18} />;
  return painel ? <AbrirEditor href={painel} rotulo={rotulo} className={cls}>{miolo}</AbrirEditor> : <button type="button" className={cls} aria-label={rotulo} title={rotulo} onClick={onClick}>{miolo}</button>;
}
/** Parte da página com o lápis no canto. */
export function Editavel({ rotulo, painel, onClick, children }: { rotulo: string; painel?: string; onClick?: () => void; children: ReactNode }) {
  const { editando } = useAjustes();
  if (!editando) return <>{children}</>;
  return <div className={s.editavel}>{children}<Lapis rotulo={rotulo} painel={painel} onClick={onClick} className={s.lapisCanto} /></div>;
}

function Topo({ titulo, texto }: { titulo: string; texto?: string }) {
  return <div style={{ paddingRight: 56 }}><h2 className={s.tituloFolha}>{titulo}</h2>{texto && <p className={s.apoio} style={{ marginTop: 6 }}>{texto}</p>}</div>;
}
function LinhaEditar({ icone, nome, sub, onClick, painel }: { icone: NomeIcone; nome: string; sub?: string; onClick?: () => void; painel?: string }) {
  const miolo = <><span className={s.icCinza}><Ic n={icone} /></span><span style={{ flex: 1, lineHeight: 1.3, textAlign: "left" }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{nome}</span>{sub && <span style={{ fontSize: 14, color: "var(--suave)" }}>{sub}</span>}</span><Ic n="avancar" t={20} /></>;
  const cls = `${s.card} ${s.toque} ${s.linha}`;
  return painel ? <AbrirEditor href={painel} rotulo={nome} className={cls}>{miolo}</AbrirEditor> : <button type="button" className={cls} onClick={onClick}>{miolo}</button>;
}

/* ---------- tudo o que dá para editar, em uma lista ---------- */
export function FolhaEditar({ d }: { d: Dados }) {
  return (
    <Folha rotulo="Editar a página">
      <div className={s.painelCorpo} style={{ paddingTop: 28, gap: 10 }}>
        <div style={{ marginBottom: 6 }}><Topo titulo="Editar a página" texto="O que você muda aqui já vale para os clientes." /></div>
        <LinhaEditar icone="lapis" nome="Nome, logo e frase" onClick={() => abrir("marca")} />
        <LinhaEditar icone="ajuste" nome="Botões e contatos" sub="Ligar, desligar, renomear e ordenar" onClick={() => abrir("botoes")} />
        <LinhaEditar icone="alca" nome="Tags de destaque" sub="Quais, ordem e cor" onClick={() => abrir("tags")} />
        <LinhaEditar icone="mais" nome="Botão flutuante" sub="O que ele abre" onClick={() => abrir("botao")} />
        {d.itens.length > 0 && <LinhaEditar icone="estrela" nome="Destaques do início" sub="O item grande e os que vêm depois" onClick={() => abrir("destaques")} />}
        <LinhaEditar icone="sacola" nome="Catálogo" sub="Itens, fotos e preços" painel="/admin/vitrine" />
        {d.itens.length > 0 && <LinhaEditar icone="lapis" nome="Título do catálogo" onClick={() => abrir("titulocat")} />}
        {d.temCardapio && <LinhaEditar icone="cardapio" nome="Cardápio" painel="/admin/cardapio" />}
        <LinhaEditar icone="oferta" nome="Vouchers" painel="/admin/vouchers" />
        {d.reserva && <LinhaEditar icone="reserva" nome="Reservas" painel="/admin/reservas" />}
        <LinhaEditar icone="presente" nome="Gift card" painel="/admin/gift" />
        <LinhaEditar icone="casa" nome={d.nomeSobre} sub="Texto, fotos e diferenciais" onClick={() => abrir("sobre")} />
        <LinhaEditar icone="relogio" nome="Horário" onClick={() => abrir("horario")} />
        <LinhaEditar icone="balao" nome="Sua IA" sub="O que ela sabe e como fala" painel="/admin/agent" />
      </div>
    </Folha>
  );
}

/* ---------- nome, logo e frase ---------- */
export function FolhaMarca({ d }: { d: Dados }) {
  const router = useRouter();
  const [nome, setNome] = useState(d.nome);
  const [frase, setFrase] = useState(d.frase ?? "");
  const [pergunta, setPergunta] = useState(d.pergunta ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return setErro("O nome não pode ficar vazio.");
    setIndo(true);
    const ok = await gravar("businesses", d.id, { name: nome.trim(), share_description: frase.trim() || null, hero_question: pergunta.trim() || null });
    setIndo(false);
    if (ok) { fecharEAtualizar(router); }
  }
  return (
    <Folha rotulo="Nome, logo e frase">
      <form onSubmit={salvar}>
        <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
          <Topo titulo="Sua marca" />
          <AbrirEditor href="/admin/config/marca#marca-logo" rotulo="Trocar o logo" className={`${s.card} ${s.toque} ${s.linha}`}><span className={s.bolinha} style={{ width: 56, height: 56 }}>{d.logo && <Img src={d.logo} alt="" sizes="56px" inteira />}</span><span style={{ flex: 1, fontSize: 16, fontWeight: 700, textAlign: "left" }}>{d.logo ? "Trocar o logo" : "Colocar o logo"}</span><Ic n="avancar" t={20} /></AbrirEditor>
          <label className={s.campo}><span>Nome</span><input value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} /></label>
          <label className={s.campo}><span>Frase da marca</span><textarea rows={2} value={frase} maxLength={140} onChange={(e) => setFrase(e.target.value)} /></label>
          <label className={s.campo}><span>Pergunta grande do início</span><input value={pergunta} maxLength={60} placeholder={d.mesa ? "Com fome de quê hoje?" : "O que você procura hoje?"} onChange={(e) => setPergunta(e.target.value)} /></label>
          {erro && <p className={s.erro} role="alert">{erro}</p>}
        </div>
        <div className={s.rodape}><button type="submit" disabled={indo} className={s.botaoGrande}>{indo ? "Salvando..." : "Salvar"}</button></div>
      </form>
    </Folha>
  );
}
export function FolhaTituloCatalogo({ d }: { d: Dados }) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(d.tituloCatalogo ?? "");
  const [texto, setTexto] = useState(d.textoCatalogo ?? "");
  const [indo, setIndo] = useState(false);
  async function salvar(e: FormEvent) {
    e.preventDefault(); setIndo(true);
    const ok = await gravar("businesses", d.id, { catalog_title: titulo.trim() || null, catalog_subtitle: texto.trim() || null });
    setIndo(false);
    if (ok) { fecharEAtualizar(router); }
  }
  return <Folha rotulo="Título do catálogo"><form onSubmit={salvar}><div className={s.painelCorpo} style={{ paddingTop: 28 }}><Topo titulo="Título do catálogo" /><label className={s.campo}><span>Título</span><input value={titulo} maxLength={50} placeholder={d.nomeCatalogo} onChange={(e) => setTitulo(e.target.value)} /></label><label className={s.campo}><span>Texto (opcional)</span><textarea rows={2} value={texto} maxLength={160} onChange={(e) => setTexto(e.target.value)} /></label></div><div className={s.rodape}><button type="submit" disabled={indo} className={s.botaoGrande}>{indo ? "Salvando..." : "Salvar"}</button></div></form></Folha>;
}

/* ---------- botões e contatos ---------- */
type Tipo = { nome: string; icone: NomeIcone; campo?: string; dica?: string; painel?: string };
const TIPOS: Record<string, Tipo> = {
  whatsapp: { nome: "WhatsApp", icone: "whats", campo: "Número com DDD", dica: "(11) 90000-0000" },
  endereco: { nome: "Como chegar", icone: "mapa", campo: "Endereço", dica: "Rua, número, bairro, cidade" },
  link: { nome: "Link", icone: "link", campo: "Link, telefone ou e-mail", dica: "https://..." },
  avaliar: { nome: "Avalie no Google", icone: "estrela", campo: "Link de avaliação do Google", dica: "https://g.page/r/..." },
  cupom: { nome: "Vouchers", icone: "oferta", painel: "/admin/vouchers" },
  reserva: { nome: "Reservas", icone: "reserva", painel: "/admin/reservas" },
  cardapio: { nome: "Cardápio", icone: "cardapio", painel: "/admin/cardapio" },
  delivery: { nome: "Delivery", icone: "moto", painel: "/admin/delivery" },
  materiais: { nome: "Materiais", icone: "arquivo", painel: "/admin/materiais" },
  vitrine: { nome: "Catálogo", icone: "sacola", painel: "/admin/vitrine" },
  gift: { nome: "Gift card", icone: "presente", painel: "/admin/gift" },
  ia: { nome: "Conversa com a IA", icone: "balao", painel: "/admin/agent" },
  sobre: { nome: "Sobre", icone: "casa" },
  outro: { nome: "Botão", icone: "link" },
};
const chaveTipo = (c: CaixaEdicao) => c.tipo === "agent" ? "ia" : c.tipo === "product" ? "vitrine" : c.tipo === "content" ? "sobre" : c.tipo === "campaign" ? "gift" : TIPOS[c.acao] ? c.acao : "outro";
const ADICIONAR = ["whatsapp", "endereco", "link", "avaliar", "cupom", "reserva", "gift", "cardapio", "delivery", "materiais"];
/** Aceita o que a pessoa digitar: site sem https, telefone solto e e-mail viram o link certo. */
function arrumarLink(v: string): string {
  const t = v.trim();
  if (!t || /^(https?:|tel:|mailto:)/i.test(t)) return t;
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(t)) return `mailto:${t}`;
  const n = t.replace(/\D/g, "");
  if (/^[\d\s()+.-]+$/.test(t) && n.length >= 10) return `tel:+${n.length <= 11 ? "55" : ""}${n}`;
  return `https://${t}`;
}

export function FolhaBotoes({ d, e }: { d: Dados; e: Edicao }) {
  const router = useRouter();
  const [caixas, setCaixas] = useState(e.caixas);
  const [aberta, setAberta] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const mudar = (id: string, p: Partial<CaixaEdicao>) => setCaixas((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c)));
  async function ligar(c: CaixaEdicao) {
    mudar(c.id, { ativa: !c.ativa });
    if (await gravar("smart_boxes", c.id, { is_active: !c.ativa })) router.refresh(); else mudar(c.id, { ativa: c.ativa });
  }
  async function ordenar(ids: string[]) {
    const nova = ids.flatMap((id) => caixas.filter((c) => c.id === id));
    // Reaproveita as posições que já existem, para não mexer no que não está na lista.
    const pos = caixas.map((c) => c.posicao).sort((a, b) => a - b).map((p, n, l) => (n && p <= l[n - 1] ? l[n - 1] + 1 : p));
    const com = nova.map((c, n) => ({ ...c, posicao: Math.max(pos[n], n) }));
    const antes = caixas;
    setCaixas(com);
    const r = await Promise.all(com.filter((c) => antes.find((x) => x.id === c.id)?.posicao !== c.posicao).map((c) => gravar("smart_boxes", c.id, { position: c.posicao })));
    if (r.every(Boolean)) router.refresh(); else setCaixas(antes);
  }
  const arrastar = useArrastarOrdem(caixas.map((c) => c.id), (l) => void ordenar(l), "botoes");
  async function criar(acao: string) {
    const t = TIPOS[acao];
    setCriando(true);
    const posicao = Math.max(0, ...caixas.map((c) => c.posicao + 1));
    const gift = acao === "gift";
    const config = gift ? {} : { label: t.nome, subtitle: "", icon: "◆", action: acao, url: acao === "endereco" ? e.endereco ?? "" : "" };
    const { data, error } = await createClient().from("smart_boxes").insert({ business_id: d.id, box_type: gift ? "campaign" : "custom", title: gift ? "Presentear" : t.nome, position: posicao, is_active: true, config }).select("id").single();
    setCriando(false);
    if (error || !data) { avisarErroSalvar(); return; }
    setCaixas((l) => [...l, { id: data.id, tipo: gift ? "campaign" : "custom", acao: gift ? "" : acao, nome: gift ? "Presentear" : t.nome, url: config.url ?? "", ativa: true, posicao, config }]);
    setAberta(data.id);
    router.refresh();
  }
  const podem = ADICIONAR.filter((a) => a === "link" || a === "endereco" || !caixas.some((c) => chaveTipo(c) === a));
  return (
    <Folha rotulo="Botões e contatos">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <Topo titulo="Botões e contatos" texto="Toque no nome para editar. Segure e arraste para ordenar." />
        <ul className={s.ordem}>
          {arrastar.ordenar(caixas, (c) => c.id).map((c) => {
            const t = TIPOS[chaveTipo(c)];
            return (
              <li key={c.id} {...arrastar.alvo(c.id)} {...(aberta === c.id ? {} : arrastar.alca(c.id))} className={arrastar.arrastando === c.id ? s.levantado : ""} style={{ flexWrap: "wrap" }}>
                <span style={{ color: c.ativa ? "#111" : "#9a9a9a", display: "flex", width: 32, justifyContent: "center" }}><Ic n={t.icone} t={22} /></span>
                <button type="button" className={s.ordemNome} style={{ flex: 1, minHeight: 44, textAlign: "left", color: c.ativa ? undefined : "#767676" }} aria-expanded={aberta === c.id} onClick={() => setAberta((v) => (v === c.id ? null : c.id))}>{c.nome || t.nome}</button>
                <button type="button" data-sem-arrastar role="switch" aria-checked={c.ativa} aria-label={`Mostrar ${c.nome || t.nome}`} className={s.chave} onClick={() => void ligar(c)}><i /></button>
                {aberta === c.id && <EditarBotao d={d} c={c} t={t} aoSalvar={(p) => { mudar(c.id, p); setAberta(null); router.refresh(); }} />}
              </li>
            );
          })}
        </ul>
        {podem.length > 0 && <div><h3 className={s.h3}>Adicionar</h3><div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{podem.map((a) => <button key={a} type="button" disabled={criando} className={s.pilula} onClick={() => void criar(a)}><Ic n={TIPOS[a].icone} t={20} />{TIPOS[a].nome}</button>)}</div></div>}
      </div>
      <div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={fecharFolha}>Pronto</button></div>
    </Folha>
  );
}
function EditarBotao({ d, c, t, aoSalvar }: { d: Dados; c: CaixaEdicao; t: Tipo; aoSalvar: (p: Partial<CaixaEdicao>) => void }) {
  const [nome, setNome] = useState(c.nome);
  const [url, setUrl] = useState(c.url || (c.acao === "whatsapp" ? d.whatsapp ?? "" : ""));
  const [indo, setIndo] = useState(false);
  async function salvar(ev: FormEvent) {
    ev.preventDefault(); setIndo(true);
    const limpo = c.acao === "link" || c.acao === "avaliar" ? arrumarLink(url) : url.trim();
    const config = { ...c.config, label: nome.trim(), ...(t.campo ? { url: limpo } : {}) };
    let ok = await gravar("smart_boxes", c.id, { config, ...(nome.trim() ? { title: nome.trim() } : {}) });
    // Reserva, gift e voucher usam o WhatsApp da marca: o número do botão vale para todos.
    if (ok && c.acao === "whatsapp" && limpo && !/^https?:/i.test(limpo)) ok = await gravar("businesses", d.id, { contact_whatsapp: limpo });
    setIndo(false);
    if (ok) aoSalvar({ nome: nome.trim(), url: limpo, config });
  }
  return (
    <form data-sem-arrastar onSubmit={salvar} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10, padding: "6px 4px 10px" }}>
      <label className={`${s.campo} ${s.campoCinza}`}><span>Nome</span><input value={nome} maxLength={30} placeholder={t.nome} onChange={(x) => setNome(x.target.value)} /></label>
      {t.campo && <label className={`${s.campo} ${s.campoCinza}`}><span>{t.campo}</span><input value={url} placeholder={t.dica} onChange={(x) => setUrl(x.target.value)} inputMode={c.acao === "whatsapp" ? "tel" : undefined} autoCapitalize="off" /></label>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button type="submit" disabled={indo} className={s.botaoEscuro} style={{ flex: 1 }}>{indo ? "Salvando..." : "Salvar"}</button>
        {t.painel && <AbrirEditor href={t.painel} rotulo={t.nome} className={`${s.pilula} ${s.pilulaCinza}`}>Configurar</AbrirEditor>}
      </div>
    </form>
  );
}

/* ---------- destaques do início ---------- */
export function FolhaDestaques({ d, atual }: { d: Dados; atual: string[] }) {
  const { salvar } = useAjustes();
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [lista, setLista] = useState(atual);
  const nomeDe = (id: string) => id.startsWith("cat:") ? id.slice(4) : d.itens.find((i) => i.id === id)?.titulo ?? "";
  const fotoDe = (id: string) => id.startsWith("cat:") ? d.catalogo.find((g) => g.nome === id.slice(4))?.ids.map((x) => d.itens.find((i) => i.id === x)?.fotos[0]).find(Boolean) : d.itens.find((i) => i.id === id)?.fotos[0];
  const por = (l: string[]) => { setLista(l); salvar({ inicio: l, principal: null }); };
  const arrastar = useArrastarOrdem(lista, por, "destaques");
  const q = semAcento(busca.trim());
  const livres = [...(d.abaCatalogo && d.catalogo.length > 1 ? d.catalogo.filter((g) => g.nome).map((g) => `cat:${g.nome}`) : []), ...d.itens.map((i) => i.id)].filter((id) => !lista.includes(id) && semAcento(nomeDe(id)).includes(q));
  return (
    <Folha rotulo="Destaques do início">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <Topo titulo="Destaques do início" texto="O primeiro com foto é o item grande. Segure e arraste para ordenar." />
        {lista.length > 0 && <ul className={s.ordem}>{arrastar.ordenar(lista, (x) => x).map((id, n) => { const f = fotoDe(id); return (
          <li key={id} {...arrastar.alvo(id)} {...arrastar.alca(id)} className={arrastar.arrastando === id ? s.levantado : ""}>
            <span style={{ color: "#8a8a8a", display: "flex" }}><Ic n="alca" t={20} /></span>
            <span className={`${s.bolinha} ${s.bolinhaIcone}`} style={{ width: 44, height: 44 }}>{f ? <Img src={f} alt="" sizes="44px" /> : <Ic n="sacola" t={20} />}</span>
            <span className={s.ordemNome}>{nomeDe(id)}</span>
            <button type="button" data-sem-arrastar className={s.mini} disabled={n === 0} aria-label={`Subir ${nomeDe(id)}`} onClick={() => { const l = [...lista]; const k = l.indexOf(id); [l[k - 1], l[k]] = [l[k], l[k - 1]]; por(l); }}><Ic n="subir" t={18} /></button>
            <button type="button" data-sem-arrastar className={s.mini} disabled={lista.length === 1} aria-label={`Tirar ${nomeDe(id)}`} onClick={() => por(lista.filter((x) => x !== id))}><Ic n="fechar" t={18} /></button>
          </li>); })}</ul>}
        <div><h3 className={s.h3}>Adicionar</h3>
          {d.itens.length > 12 && <label className={s.campo} style={{ marginBottom: 12 }}><span>Buscar item</span><input value={busca} onChange={(e) => setBusca(e.target.value)} /></label>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{livres.slice(0, 40).map((id) => { const f = fotoDe(id); return <button key={id} type="button" disabled={lista.length >= 20} className={`${s.pilula} ${s.pilulaFoto}`} style={{ maxWidth: "100%" }} aria-label={`Adicionar ${nomeDe(id)}`} onClick={() => por([...lista, id])}><span className={`${s.bolinha} ${s.bolinhaIcone}`}>{f ? <Img src={f} alt="" sizes="40px" /> : <Ic n="sacola" t={18} />}</span><span className={s.ordemNome}>{nomeDe(id)}</span><Ic n="mais" t={16} /></button>; })}{livres.length === 0 && <p className={s.apoio}>Nada para adicionar.</p>}</div>
        </div>
        <button type="button" className={s.link} style={{ alignSelf: "center" }} onClick={() => { salvar({ inicio: null, principal: null }); fecharEAtualizar(router, 600); }}>Deixar automático</button>
      </div>
      <div className={s.rodape}><button type="button" className={s.botaoGrande} onClick={() => { fecharEAtualizar(router); }}>Pronto</button></div>
    </Folha>
  );
}

/* ---------- horário ---------- */
const DIAS = ["D", "S", "T", "Q", "Q", "S", "S"], DIAS_NOME = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export function FolhaHorario({ e }: { e: Edicao }) {
  const { salvar } = useAjustes();
  const router = useRouter();
  const [l, setL] = useState<JanelaHorario[]>(e.horarios.length ? e.horarios : [{ dias: [1, 2, 3, 4, 5], abre: "09:00", fecha: "18:00" }]);
  const [indo, setIndo] = useState(false);
  const mudar = (n: number, p: Partial<JanelaHorario>) => setL((x) => x.map((j, k) => (k === n ? { ...j, ...p } : j)));
  // Um dia só pode estar em um horário: marcar aqui tira do outro.
  const dia = (n: number, x: number) => setL((v) => v.map((j, k) => ({ ...j, dias: k === n ? (j.dias.includes(x) ? j.dias.filter((y) => y !== x) : [...j.dias, x].sort()) : l[n].dias.includes(x) ? j.dias : j.dias.filter((y) => y !== x) })));
  async function gravarTudo(v: JanelaHorario[]) { setIndo(true); await salvar({ horarios: v }); setIndo(false); fecharEAtualizar(router); }
  return (
    <Folha rotulo="Horário">
      <div className={s.painelCorpo} style={{ paddingTop: 28 }}>
        <Topo titulo="Horário" texto="Aparece embaixo do nome: aberto ou fechado agora." />
        {l.map((j, n) => (
          <div key={n} className={s.card} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div role="group" aria-label="Dias" style={{ display: "flex", justifyContent: "space-between", gap: 4 }}>{DIAS.map((x, k) => <button key={k} type="button" aria-pressed={j.dias.includes(k)} aria-label={DIAS_NOME[k]} className={`${s.diaBola} ${j.dias.includes(k) ? s.diaBolaOn : ""}`} onClick={() => dia(n, k)}>{x}</button>)}</div>
            <div style={{ display: "flex", gap: 10 }}>{(["abre", "fecha"] as const).map((k) => <label key={k} className={`${s.campo} ${s.campoCinza}`} style={{ flex: 1, minWidth: 0 }}><span>{k === "abre" ? "Abre" : "Fecha"}</span><input type="time" value={j[k]} onChange={(x) => mudar(n, { [k]: x.target.value })} /></label>)}</div>
            <label className={s.aceite}><input type="checkbox" checked={!!j.feriado} onChange={(x) => setL((v) => v.map((y, k) => ({ ...y, feriado: k === n ? x.target.checked : false })))} /><span>Vale também nos feriados</span></label>
            {l.length > 1 && <button type="button" className={s.link} onClick={() => setL((v) => v.filter((_, k) => k !== n))}>Remover</button>}
          </div>
        ))}
        {l.length < 4 && <button type="button" className={s.pilula} style={{ alignSelf: "flex-start" }} onClick={() => setL((v) => [...v, { dias: [0, 1, 2, 3, 4, 5, 6].filter((x) => !v.some((j) => j.dias.includes(x))), abre: "10:00", fecha: "16:00" }])}><Ic n="mais" t={18} />Outro horário</button>}
        {e.horarios.length > 0 && <button type="button" className={s.link} style={{ alignSelf: "center" }} onClick={() => void gravarTudo([])}>Não mostrar horário</button>}
      </div>
      <div className={s.rodape}><button type="button" disabled={indo || l.every((j) => j.dias.length === 0) || l.some((j) => !j.abre || !j.fecha)} className={s.botaoGrande} onClick={() => void gravarTudo(l.filter((j) => j.dias.length))}>{indo ? "Salvando..." : "Salvar"}</button></div>
    </Folha>
  );
}

/* ---------- a casa ---------- */
export function FolhaSobre({ d, e, parte }: { d: Dados; e: Edicao; parte: string }) {
  const router = useRouter();
  const ok = () => router.refresh();
  if (["texto", "diferenciais", "fotos"].includes(parte)) return <SobreEditorSheet parte={parte as SobreParte} businessId={d.id} texto={e.sobre} cards={e.cards} fotos={e.fotos} onSalvoTexto={ok} onSalvoCards={ok} onSalvoFotos={ok} onFechar={fecharFolha} />;
  return (
    <Folha rotulo={`Editar ${d.nomeSobre}`}>
      <div className={s.painelCorpo} style={{ paddingTop: 28, gap: 10 }}>
        <div style={{ marginBottom: 6 }}><Topo titulo={d.nomeSobre} /></div>
        <LinhaEditar icone="lapis" nome="Texto" sub={e.sobre ? undefined : "Ainda sem texto"} onClick={() => abrir("sobre", "texto")} />
        <LinhaEditar icone="estrela" nome="Fotos" onClick={() => abrir("sobre", "fotos")} />
        <LinhaEditar icone="certo" nome="Diferenciais" onClick={() => abrir("sobre", "diferenciais")} />
        <LinhaEditar icone="relogio" nome="Horário" onClick={() => abrir("horario")} />
        <LinhaEditar icone="cartao" nome="Pagamento e contatos" painel="/admin/config/marca#contatos" />
      </div>
    </Folha>
  );
}
