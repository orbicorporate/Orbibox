"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { IconeRede, type Rede } from "@/lib/redesSociais";
import { instagramReelId, youtubeId } from "@/lib/showcase";
import { trackClick, type ClickKind } from "@/lib/track";
import { numeroWa } from "@/lib/whatsapp";
import { rotaDoEndereco } from "./rota";
import s from "./vitrine.module.css";

export type Item = {
  id: string; titulo: string; descricao: string | null; preco: number | null; precoTexto?: string | null; fotos: string[]; videos?: string[];
  categoria?: string | null; sobre?: boolean; externo?: string | null; site?: string | null; gancho?: string | null;
  destaques?: string[]; anexos?: { url: string; nome: string }[]; lista?: { titulo: string; destino: "whatsapp" | "delivery" | "link" | "nenhum"; itens: SubItem[] } | null;
};
/** Opção dentro de um item (os cortes do Rodízio, os pratos do Ano Novo). */
export type SubItem = { id: string; nome: string; descricao: string | null; preco: number | null; fotos: string[]; esgotado: boolean; link: string | null };
export type Prato = { id: string; nome: string; descricao: string | null; foto: string | null; preco: number | null };
export type Voucher = { id: string; titulo: string; descricao: string | null; foto: string | null; etiqueta: string | null; janela: string | null; soFas: boolean; dias: number | null; total: number | null; restam: number | null };
export type LinkMarca = { id: string; nome: string; url: string; tipo: "link" | "site" | "rede" | "fone" | "email" | "avaliar"; rede: Rede | null };
export type TagSalva = { id: string; cor: string };
/** Escolhas do dono para o visual. null = ele ainda não mexeu, vale o padrão montado com o que já tem ligado. */
export type JanelaHorario = { dias: number[]; abre: string; fecha: string; feriado?: boolean };
export type Ajustes = { flutuante: string[] | null; tags: TagSalva[] | null; principal: string | null; /** Destaques do início, na ordem do dono. */ inicio: string[] | null; horarios?: JanelaHorario[] };
export type CaixaEdicao = { id: string; tipo: string; acao: string; nome: string; url: string; ativa: boolean; posicao: number; config: Record<string, unknown> };
/** Só vai para o navegador do dono: o que ele precisa para editar na própria página. */
export type Edicao = { caixas: CaixaEdicao[]; horarios: JanelaHorario[]; endereco: string | null; sobre: string; cards: { icon?: string; title: string; description?: string }[]; fotos: string[] };
export type Dados = {
  id: string; nome: string; slug: string; logo: string | null; gratis: boolean;
  /** Restaurante, bar ou café: muda as palavras e o jeito das fotos. */
  mesa: boolean;
  /** Nome por cima da foto (comida, ou quando o dono prefere assim). Senão, foto limpa com faixa branca. */
  nomeNaFoto: boolean;
  pergunta: string | null; frase: string | null; capa: string | null;
  /** Nome da IA, ou null quando o plano não tem conversa. */
  agente: string | null; perguntas: string[];
  whatsapp: string | null; urlWhatsapp: string | null;
  enderecos: { id: string; nome: string; texto: string }[]; links: LinkMarca[];
  sobre: string | null; nomeSobre: string; fotosSobre: string[]; videosSobre: string[]; diferenciais: { titulo: string; texto: string | null }[]; pagamentos: string[];
  horario: { aberto: boolean; texto: string; linhas: string[] } | null;
  nota: number | null; avaliacoes: number; fas: number; depoimentos: { id: string; nome: string; nota: number; texto: string }[];
  delivery: { id: string; nome: string; url: string }[]; materiais: { id: string; titulo: string; descricao: string; url: string; contato: boolean }[];
  itens: Item[]; catalogo: { nome: string; ids: string[] }[]; abaCatalogo: boolean; home: string[]; pilulas: string[];
  nomeCatalogo: string; tituloCatalogo: string | null; textoCatalogo: string | null;
  secoes: { id: string; nome: string; pratos: Prato[] }[]; pdfs: { url: string; nome: string }[]; temCardapio: boolean;
  vouchers: Voucher[]; ofereceVouchers: boolean;
  fidelidade: { nome: string; usos: number | null; regras: string | null; premios: { nome: string; pontos: number }[] } | null;
  gift: { fotos: string[]; minimo: number; valores: number[]; livre: boolean } | null;
  reserva: { dias: number[]; abre: string; fecha: string; intervalo_min: number; capacidade: number | null; max_pessoas: number; dias_a_frente: number; antecedencia_min: number; aviso: string | null; datas_fechadas: string[] | null; fechar_feriados?: boolean | null } | null;
  ajustes: Ajustes; edicao: Edicao | null;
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
  casa: "M5 10.5V20h14v-9.5M3.5 10.5 5.3 5h13.4l1.8 5.5a2.1 2.1 0 0 1-4.2 0 2.1 2.1 0 0 1-4.3 0 2.1 2.1 0 0 1-4.3 0 2.1 2.1 0 0 1-4.2 0zM10 20v-4.5h4V20",
  coroa: "M4 8.5l3.8 3.2L12 5.5l4.2 6.2L20 8.5 18.5 18h-13z",
  telefone: "M6.8 4.5h3l1.4 3.8-1.9 1.4a11 11 0 0 0 5 5l1.4-1.9 3.8 1.4v3a1.8 1.8 0 0 1-2 1.8A14.6 14.6 0 0 1 5 6.500a1.8 1.8 0 0 1 1.8-2z",
  estrela: "M12 4l2.4 5 5.5.7-4 3.8 1 5.5L12 16.300 7.100 19l1-5.500-4-3.800 5.500-.7z",
  coracao: "M12 19.500S4.500 15 4.500 9.700A3.900 3.900 0 0 1 12 8a3.900 3.900 0 0 1 7.500 1.700C19.500 15 12 19.500 12 19.500z",
  site: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM4 12h16M12 4c2.300 2.300 3.300 5 3.300 8s-1 5.700-3.300 8c-2.300-2.300-3.300-5-3.300-8s1-5.700 3.300-8z",
  moto: "M6 18.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM18 18.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8.500 16h7M14 6h2.500l2 7.500M8.500 16c0-3 2-5 5-5h3.800M5 10h5",
  arquivo: "M7 4h7l4 4v12H7zM14 4v4h4M10 12.500h5M10 16h5",
  sino: "M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10.300 20.500h3.400",
  relogio: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 7.800V12l2.800 1.800",
  cartao: "M4 6.500h16v11H4zM4 10.300h16M7 14.500h3.500",
  enviar: "M12 19V5.500M6.500 11 12 5.500l5.500 5.500",
  whats: "M4 20l1.3-4A8 8 0 1 1 8.200 18.900zM9.300 8.600c-.5 2.900 2.900 6.500 6 6.100.7-.1 1.100-.9.9-1.500l-1.700-.8-1 .9c-1.100-.4-2-1.300-2.400-2.400l.9-1-.8-1.700c-.7-.2-1.700-.2-1.900.4z",
  rota: "M20 4 4 10.800l6.700 2.500L13.200 20z",
  ajuste: "M4 8h9M17 8h3M4 16h3M11 16h9M15 10.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM9 18.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z",
  subir: "M12 19V5.500M6.500 11 12 5.500l5.500 5.500",
  link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1",
  alca: "M5 9h14M5 15h14",
  certo: "M5.500 12.500l4.300 4.300 8.700-9.300",
  copiar: "M9 9h10v10H9zM5 15V5h10",
  email: "M4 6.5h16v11H4zM4.5 7l7.5 6 7.5-6",
  lapis: "M5 19l.8-3.700L16 5.100l2.900 2.900L8.700 18.200zM13.800 7.300l2.900 2.900",
  sacola: "M6 8.500h12l1 11.500H5zM9 8.500V7a3 3 0 0 1 6 0v1.500",
  instagram: "M8.5 4h7A4.5 4.5 0 0 1 20 8.5v7a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5v-7A4.5 4.5 0 0 1 8.5 4zM12 15.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM16.7 7.3h.01",
};
export type NomeIcone = keyof typeof I;
export function Ic({ n, t = 22, cheio }: { n: NomeIcone; t?: number; cheio?: boolean }) {
  return <svg width={t} height={t} viewBox="0 0 24 24" fill={cheio ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flex: "none" }}><path d={I[n]} /></svg>;
}
/** Ícone de uma ação: o da rede social quando é uma rede, senão o da nossa família. */
export const IcAcao = ({ a, t = 22 }: { a: { icone: NomeIcone; rede?: Rede | null }; t?: number }) => a.rede && a.rede !== "instagram" ? <IconeRede rede={a.rede} size={t - 2} /> : <Ic n={a.icone} t={t} />;
export const Brilho = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M11 3l2.2 6.3L19.5 11.5l-6.3 2.2L11 20l-2.2-6.3L2.5 11.5l6.3-2.2zM19 2.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" /></svg>;

/* ---------- fotos: as nossas passam pelo otimizador; as que moram no site da marca vão direto ---------- */
const otimiza = (u: string) => /^https:\/\/bzuajbbwueptvkngtsoy\.supabase\.co\/storage\/v1\/object\/public\//.test(u) && !/\.(svg|gif)(\?|$)/i.test(u);
export function Img({ src, alt, sizes, prioridade, inteira }: { src: string; alt: string; sizes: string; prioridade?: boolean; inteira?: boolean }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;
  const style: CSSProperties = { objectFit: inteira ? "contain" : "cover" };
  if (otimiza(src)) return <Image src={src} alt={alt} fill sizes={sizes} style={style} loading={prioridade ? "eager" : "lazy"} fetchPriority={prioridade ? "high" : undefined} onError={() => setFalhou(true)} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={prioridade ? "eager" : "lazy"} referrerPolicy="no-referrer" style={{ ...style, position: "absolute", inset: 0, width: "100%", height: "100%" }} onError={() => setFalhou(true)} />;
}
/** Vídeo do YouTube ou reels do Instagram dentro da página. */
export function Video({ url, titulo }: { url: string; titulo: string }) {
  const yt = youtubeId(url), ig = instagramReelId(url);
  if (!yt && !ig) return null;
  return <iframe className={s.video} style={{ aspectRatio: yt ? "16 / 9" : "9 / 16" }} loading="lazy" title={titulo} src={yt ? `https://www.youtube.com/embed/${yt}?rel=0&modestbranding=1` : `https://www.instagram.com/reel/${ig}/embed`} allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowFullScreen />;
}

/* ---------- medição: cada toque entra nos números do dono ---------- */
const quem: { negocio: string; sessao: string | null } = { negocio: "", sessao: null };
export const identificar = (negocio: string, sessao: string | null) => { quem.negocio = negocio; quem.sessao = sessao; };
export const sessaoAtual = () => quem.sessao;
export const contar = (kind: ClickKind, extra: { contentItemId?: string; targetUrl?: string } = {}) => { if (quem.negocio) void trackClick({ businessId: quem.negocio, sessionId: quem.sessao, kind, ...extra }); };

/* ---------- escolhas do dono ---------- */
export const AjustesCtx = createContext<{ ajustes: Ajustes; dono: boolean; editando: boolean; salvar: (a: Partial<Ajustes>) => void | Promise<void> }>({ ajustes: { flutuante: null, tags: null, principal: null, inicio: null }, dono: false, editando: false, salvar: () => {} });
export const useAjustes = () => useContext(AjustesCtx);

export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v % 1 ? 2 : 0 });
export const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const zap = (d: Dados, texto: string) => `https://wa.me/${numeroWa(d.whatsapp)}?text=${encodeURIComponent(texto)}`;
export const mascaraTel = (v: string) => {
  const n = v.replace(/\D/g, "").slice(0, 11);
  if (n.length <= 2) return n;
  const corte = n.length > 10 ? 7 : 6;
  return `(${n.slice(0, 2)}) ${n.slice(2, corte)}${n.length > corte ? `-${n.slice(corte)}` : ""}`;
};

/* ---------- navegação: cada tela tem endereço, e o voltar do celular funciona ---------- */
export const AVISO = "vitrine:rota";
export const assinar = (f: () => void) => {
  window.addEventListener("popstate", f);
  window.addEventListener(AVISO, f);
  return () => { window.removeEventListener("popstate", f); window.removeEventListener(AVISO, f); };
};
/** Rolagem de cada folha de item, guardada ao entrar em uma opção de dentro dela. */
const rolagens = new Map<string, number>();
/** Quantos passos e folhas há atrás desta posição. Fica no histórico, então o voltar do celular nunca descompassa. */
type Marca = { p: number; f: number };
const marca = (): Marca => (window.history.state as { jnd?: Marca } | null)?.jnd ?? { p: 0, f: 0 };
/** A tela atual: o "#" manda; sem ele, valem os links antigos (?v=, ?cardapio=1, /p/ID...). */
export const rota = () => window.location.hash.slice(1) || rotaDoEndereco(window.location.pathname, new URLSearchParams(window.location.search));
/** Endereço limpo da marca. A prévia do painel (?preview=1) continua sendo prévia ao navegar. */
const raiz = () => `/${window.location.pathname.split("/")[1]}${new URLSearchParams(window.location.search).get("preview") === "1" ? "?preview=1" : ""}`;
const partes = () => rota().split("/");
const avisar = () => window.dispatchEvent(new Event(AVISO));
/** Vai para uma tela: "" (início), cardapio, vouchers, casa, reservar, presente. */
export function ir(tela: string) {
  if (rota() === tela) { window.scrollTo(0, 0); return; }
  window.history.pushState({ jnd: { p: marca().p + 1, f: 0 } }, "", raiz() + (tela ? `#${tela}` : ""));
  window.scrollTo(0, 0);
  avisar();
}
/** Abre uma folha por cima da tela atual (item, voucher, chat...). */
export function abrir(tipo: string, id = "1") {
  if (tipo === "item") rolagens.delete(id);
  const m = marca();
  window.history.pushState({ jnd: { p: m.p + 1, f: m.f + 1 } }, "", `${raiz()}#${partes()[0]}/${tipo}/${encodeURIComponent(id)}`);
  avisar();
}
/** Troca o conteúdo da folha aberta sem criar mais um passo no voltar. */
export function trocar(tipo: string, id: string) {
  window.history.replaceState({ jnd: marca() }, "", `${raiz()}#${partes()[0]}/${tipo}/${encodeURIComponent(id)}`);
  avisar();
}
/** Abre o catálogo já na categoria escolhida. */
export function irCategoria(nome: string) { ir(`catalogo/cat/${encodeURIComponent(nome)}`); }
/** Depois de rolar até a categoria, o endereço volta a ser o do catálogo (fechar um item não rola de novo). */
export function soltarCategoria() { window.history.replaceState({ jnd: marca() }, "", `${raiz()}#catalogo`); avisar(); }
/** Fecha a folha e só então recarrega os dados: voltar no histórico cancela uma
 *  atualização que já esteja no meio do caminho, e a tela ficaria com o valor antigo. */
export function fecharEAtualizar(router: { refresh: () => void }, espera = 80) {
  let feito = false;
  const ir = () => { if (feito) return; feito = true; window.removeEventListener("popstate", ir); setTimeout(() => router.refresh(), espera); };
  window.addEventListener("popstate", ir);
  fecharFolha();
  setTimeout(ir, 500);
}
export function fecharFolha() {
  if (marca().f > 0) { window.history.back(); return; }
  const tela = partes()[0];
  window.history.replaceState(null, "", raiz() + (tela ? `#${tela}` : ""));
  avisar();
}
export function voltar() {
  if (marca().p > 0) window.history.back(); else ir("");
}

/* ---------- memória deste aparelho (nome, vouchers pegos, curtidas, botão flutuante) ---------- */
const cru = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
export function guardar(k: string, v: unknown) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } avisar(); }
export function useGuardado<T>(k: string, padrao: T): T {
  const v = useSyncExternalStore(assinar, () => cru(k), () => null);
  return useMemo(() => { try { return v == null ? padrao : JSON.parse(v) as T; } catch { return padrao; } }, [v, padrao]);
}
/** Nome e WhatsApp já deixados neste aparelho (mesma memória da página antiga). */
export function contatoSalvo(negocio: string): { nome: string; tel: string } {
  try { const v = JSON.parse(cru(`orbi_visitante_${negocio}`) ?? "{}") as { nome?: string; whatsapp?: string }; return { nome: v.nome ?? "", tel: mascaraTel(v.whatsapp ?? "") }; } catch { return { nome: "", tel: "" }; }
}
export const guardarContato = (negocio: string, nome: string, tel: string) => guardar(`orbi_visitante_${negocio}`, { nome: nome.trim(), whatsapp: tel || contatoSalvo(negocio).tel });
export const telOk = (t: string) => t.replace(/\D/g, "").length >= 10;

/* ---------- peças ---------- */
type PropsCard = { nome: string; sub?: string | null; foto: string | null; largo?: boolean; alto?: number; onClick: (e: MouseEvent<HTMLButtonElement>) => void };
export function CardFoto({ nome, sub, foto, largo, alto = 196, onClick }: PropsCard) {
  return (
    <button type="button" className={`${s.foto} ${s.sombra} ${s.toque}`} style={{ height: alto, borderRadius: 28, gridColumn: largo ? "1 / -1" : undefined }} onClick={onClick}>
      {foto && <Img src={foto} alt="" sizes={largo ? "440px" : "220px"} />}
      <span className={s.sobre} style={{ left: 16, right: 16, bottom: 14 }}>
        <span className={s.duasLinhas} style={{ fontSize: 16, fontWeight: 700 }}>{nome}</span>
        {sub && <span style={{ fontSize: 14 }}>{sub}</span>}
      </span>
    </button>
  );
}
/** Produto: foto limpa em cima, nome e preço na faixa branca embaixo. */
export function CardProduto({ nome, sub, foto, onClick }: PropsCard) {
  return (
    <button type="button" className={`${s.produto} ${s.toque}`} onClick={onClick}>
      <span className={s.produtoFoto}>{foto && <Img src={foto} alt="" sizes="220px" />}</span>
      <span className={s.produtoTexto}><span className={s.duasLinhas}>{nome}</span>{sub && <span>{sub}</span>}</span>
    </button>
  );
}
/** Item sem foto: uma linha limpa, com descrição e preço quando existem. */
export function LinhaItem({ nome, texto, sub, onClick }: { nome: string; texto?: string | null; sub?: string | null; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button type="button" className={`${s.card} ${s.toque} ${s.linha}`} style={{ gridColumn: "1 / -1" }} onClick={onClick}>
      <span style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}><span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{nome}</span>{texto && <span className={s.duasLinhas} style={{ fontSize: 14, color: "var(--suave)" }}>{texto}</span>}{sub && <span style={{ display: "block", fontSize: 14, fontWeight: 600, marginTop: 2 }}>{sub}</span>}</span>
      <Ic n="avancar" t={20} />
    </button>
  );
}

/** Onde a folha estava rolada antes de abrir uma opção de dentro dela; ao voltar, retoma dali. */
export function lembrarRolagem(chave: string, el: Element) { rolagens.set(chave, el.closest("[role=dialog]")?.scrollTop ?? 0); }

export function Folha({ rotulo, cheia, memoria, children }: { rotulo: string; cheia?: boolean; memoria?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus({ preventScroll: true });
    if (memoria && rolagens.has(memoria) && ref.current) { ref.current.scrollTop = rolagens.get(memoria) ?? 0; rolagens.delete(memoria); }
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
  }, [memoria]);
  return (
    <div className={s.folha}>
      <button type="button" className={s.fundo} aria-label="Fechar" tabIndex={-1} onClick={fecharFolha} />
      <div ref={ref} className={`${s.painel} ${cheia ? s.painelCheio : ""}`} role="dialog" aria-modal="true" aria-label={rotulo} tabIndex={-1}>
        <div style={{ position: "sticky", top: 0, height: 0, zIndex: 4 }}><button type="button" className={`${s.redondo} ${s.fechar}`} style={{ justifyContent: "center" }} aria-label="Fechar" onClick={fecharFolha}><Ic n="fechar" /></button></div>
        {children}
      </div>
    </div>
  );
}

/* ---------- retorno ---------- */
export function Check() {
  return <span className={s.check}><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5.5 12.5l4.3 4.3 8.7-9.3" /></svg></span>;
}
