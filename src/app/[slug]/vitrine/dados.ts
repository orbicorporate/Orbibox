import { lerAnexos, tituloPadraoAnexo } from "@/lib/anexo";
import { lerPdfs, lerSecoes } from "@/lib/cardapio";
import { appPorId, appsAtivos, linkDoApp } from "@/lib/delivery";
import { nomeFeriado } from "@/lib/feriados";
import { agoraBrasilia, lerHorario, type Horario } from "@/lib/horario";
import { fotosDoItem, lerLista, urlSegura } from "@/lib/lista";
import { lerMateriais } from "@/lib/materiais";
import { caixaBloqueadaNoGratis } from "@/lib/planoGratis";
import { getOwnerHasAiChat, getOwnerHasVouchers, getOwnerIsFree } from "@/lib/plans";
import { nomeDaRede, redeDoLink } from "@/lib/redesSociais";
import { filterLive } from "@/lib/scheduling";
import { capaDoItem, formatPrice, groupByCategory, isVideoUrl } from "@/lib/showcase";
import { createServiceClient } from "@/lib/supabase/service";
import type { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import { rotuloJanela } from "@/lib/validadeVoucher";
import { descontoCurto } from "@/lib/voucherDesconto";
import type { Ajustes, Dados, Item, LinkMarca } from "./base";

type Negocio = Database["public"]["Tables"]["businesses"]["Row"];
type Config = { action?: string; url?: string; label?: string; categoria?: string; apps?: unknown; horario?: unknown };
type Caixa = { id: string; box_type: string; title: string | null; is_active: boolean; position: number; config: unknown; starts_at: string | null; ends_at: string | null };

const PAGAMENTO: Record<string, string> = { credito: "Crédito", debito: "Débito", pix: "Pix", dinheiro: "Dinheiro", boleto: "Boleto", parcelado: "Parcelado" };
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const textos = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === "string" && !!x.trim());

/* ---------- horário ---------- */
const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hora = (t: string) => `${Number(t.slice(0, 2)) % 24}h${t.endsWith(":00") ? "" : t.slice(3, 5)}`;
type Janela = Horario & { feriado?: boolean };
function diasTexto(h: Janela): string {
  const d = [...h.dias].sort((a, b) => a - b);
  const nome = d.length === 7 ? "Todos os dias" : d.length > 2 && d.every((x, i) => !i || x === d[i - 1] + 1) ? `${DIAS[d[0]]} a ${DIAS[d[d.length - 1]]}` : d.map((x) => DIAS[x]).join(", ");
  const t = h.feriado ? `${nome} e feriado` : nome;
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/** Aberto ou fechado agora, em Brasília. Só existe quando o dono cadastrou o horário. */
function situacao(janelas: Janela[]): Dados["horario"] {
  if (janelas.length === 0) return null;
  const agora = agoraBrasilia();
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const doDia = (soma: number) => {
    const data = new Date(`${hoje}T12:00:00Z`);
    data.setUTCDate(data.getUTCDate() + soma);
    const feriado = nomeFeriado(data.toISOString().slice(0, 10)) ? janelas.find((j) => j.feriado) : undefined;
    return feriado ?? janelas.find((j) => j.dias.includes(data.getUTCDay()));
  };
  const linhas = janelas.map((j) => `${diasTexto(j)}, ${hora(j.abre)} às ${hora(j.fecha)}`);
  const ontem = doDia(-1);
  if (ontem && min(ontem.fecha) < min(ontem.abre) && agora.minutos < min(ontem.fecha)) return { aberto: true, texto: `Aberto até ${hora(ontem.fecha)}`, linhas };
  const h = doDia(0);
  if (h && agora.minutos < min(h.abre)) return { aberto: false, texto: `Abre hoje às ${hora(h.abre)}`, linhas };
  if (h && (min(h.fecha) <= min(h.abre) || agora.minutos < min(h.fecha))) return { aberto: true, texto: `Aberto até ${hora(h.fecha)}`, linhas };
  for (let i = 1; i <= 7; i++) {
    const p = doDia(i);
    if (p) return { aberto: false, texto: `Abre ${i === 1 ? "amanhã" : DIAS[(agora.dia + i) % 7]} às ${hora(p.abre)}`, linhas };
  }
  return { aberto: false, texto: "Fechado agora", linhas };
}

/* ---------- ajustes do dono (tags, botão flutuante, foto principal) ---------- */
export function lerAjustes(raw: unknown): Ajustes {
  const a = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  return {
    flutuante: Array.isArray(a.flutuante) ? textos(a.flutuante) : null,
    tags: Array.isArray(a.tags) ? (a.tags as { id?: unknown; cor?: unknown }[]).filter((t) => typeof t?.id === "string" && typeof t?.cor === "string").map((t) => ({ id: t.id as string, cor: t.cor as string })) : null,
    principal: typeof a.principal === "string" ? a.principal : null,
    inicio: Array.isArray(a.inicio) ? textos(a.inicio) : null,
  };
}

function listaDe(raw: unknown): Item["lista"] {
  const l = lerLista(raw);
  const itens = (l?.itens ?? []).filter((x) => x.nome.trim()).map((x) => ({ id: x.id, nome: x.nome.trim(), descricao: x.descricao?.trim() || null, preco: x.preco ?? null, fotos: fotosDoItem(x), esgotado: !!x.esgotado, link: urlSegura(x.link) }));
  return l && itens.length ? { titulo: l.titulo.trim() || "Opções", destino: l.destino, itens } : null;
}

const fone = (v: string | null | undefined) => {
  const n = (v ?? "").replace(/\D/g, "");
  return n.length >= 10 ? `+${n.length <= 11 ? "55" : ""}${n}` : null;
};

/**
 * Tudo o que a página pública mostra de um negócio. Só entra o que o dono deixou ligado:
 * voucher, gift, reserva, delivery e cardápio dependem do botão ativo no painel.
 */
export async function carregarVitrine(sb: Awaited<ReturnType<typeof createClient>>, b: Negocio, { voucher: slugVoucher, dono = false, rascunho }: { voucher?: string | null; dono?: boolean; /** Item em rascunho que o dono está conferindo. */ rascunho?: string } = {}): Promise<Dados> {
  const svc = createServiceClient();
  // Funções e tabelas do clube e da fidelidade ainda não estão nos tipos gerados do banco.
  const livre = sb as unknown as { rpc: (n: string, a: Record<string, string>) => PromiseLike<{ data: unknown }> };
  const svcLivre = svc as unknown as { from: (t: string) => { select: (c: string) => { eq: (c: string, v: string) => { maybeSingle: () => PromiseLike<{ data: unknown }>; order: (c: string) => PromiseLike<{ data: unknown }> } } } };
  const [itensRes, caixasRes, vouchersRes, giftRes, reservaRes, agenteRes, temIa, temVouchers, gratis, resumo, avaliacoes, clubeRes, pontosRes, premiosRes] = await Promise.all([
    sb.from("content_items").select("id, title, description, price, price_type, price_max, duracao, image_url, gallery_urls, brand_label, position, title_placement, target_url, link_kind, starts_at, ends_at, lista, highlights, images, orbi_hook").eq("business_id", b.id).or(dono && rascunho ? `status.eq.published,id.eq.${rascunho}` : "status.eq.published").order("position", { ascending: true }),
    // Com o cliente de serviço, para saber também o que o dono desligou (catálogo escondido de propósito).
    svc.from("smart_boxes").select("id, box_type, title, is_active, position, config, starts_at, ends_at").eq("business_id", b.id).order("position", { ascending: true }),
    sb.from("vouchers").select("id, title, description, image_url, badge, show_discount, discount_type, discount_value, apenas_fas, dias_semana, hora_inicio, hora_fim, expires_hours, quantity_total, quantity_claimed").eq("business_id", b.id).eq("is_active", true).eq("privado", false).order("created_at", { ascending: false }),
    sb.from("gift_settings").select("enabled, art_url, art_urls, suggested_values, allow_custom_value, min_value_cents").eq("business_id", b.id).maybeSingle(),
    sb.from("reservas_config").select("dias, abre, fecha, intervalo_min, capacidade, max_pessoas, dias_a_frente, antecedencia_min, aviso, datas_fechadas, fechar_feriados").eq("business_id", b.id).maybeSingle(),
    // Só membros leem agent_configs; a página pública usa apenas o nome e as perguntas sugeridas.
    svc.from("agent_configs").select("agent_name, suggested_questions").eq("business_id", b.id).maybeSingle(),
    getOwnerHasAiChat(b.owner_id),
    getOwnerHasVouchers(b.owner_id),
    getOwnerIsFree(b.owner_id),
    livre.rpc("clube_resumo", { p_business: b.id }),
    livre.rpc("clube_avaliacoes", { p_business: b.id }),
    svcLivre.from("clube_config").select("ativo, nome, usos_mes, dias, hora_inicio, hora_fim, regras").eq("business_id", b.id).maybeSingle(),
    svcLivre.from("fidelidade_config").select("*").eq("business_id", b.id).maybeSingle(),
    svcLivre.from("fidelidade_premios").select("nome, pontos").eq("business_id", b.id).order("pontos"),
  ]);

  const todas = (caixasRes.data ?? []) as Caixa[];
  const caixas = filterLive(todas.filter((c) => c.is_active)).filter((c) => !gratis || !caixaBloqueadaNoGratis(c));
  const cfg = (c: Caixa) => (c.config ?? {}) as Config;
  const rotulo = (c: Caixa) => cfg(c).label?.trim() || c.title?.trim() || "";
  const comAcao = (a: string) => caixas.filter((c) => c.box_type === "custom" && cfg(c).action === a);
  const cru = (b as unknown as { vitrine?: Record<string, unknown> | null }).vitrine ?? null;
  const fotosTrocadas = (cru?.fotos ?? {}) as Record<string, string>;
  const destaques = (Array.isArray(b.home_destaques) ? b.home_destaques : []) as { t?: string; id?: string }[];

  /* itens */
  const brutos = itensRes.data ?? [];
  const itens: Item[] = [...filterLive(brutos.filter((i) => i.id !== rascunho)), ...brutos.filter((i) => i.id === rascunho)].filter((i) => i.title?.trim()).map((i) => {
    const capa = fotosTrocadas[i.id] ?? capaDoItem(i.image_url, i.gallery_urls);
    const destino = urlSegura(i.target_url ?? undefined);
    return {
      id: i.id,
      titulo: i.title.trim(),
      descricao: i.description?.trim() || null,
      preco: i.price == null ? null : Number(i.price),
      precoTexto: [formatPrice({ price: i.price == null ? null : Number(i.price), price_type: i.price_type, price_max: i.price_max == null ? null : Number(i.price_max) }), i.duracao?.trim()].filter(Boolean).join(" · ") || null,
      categoria: i.brand_label?.trim() || null,
      sobre: i.title_placement === "sobre",
      // Categoria de loja e item externo vão direto para o site do dono, como ele configurou.
      externo: destino && (i.link_kind === "categoria" || i.link_kind === "externo") ? destino : null,
      site: destino,
      gancho: i.orbi_hook?.trim() || null,
      destaques: textos(i.highlights),
      anexos: lerAnexos(i.images).map((a) => ({ url: a.url, nome: a.titulo.trim() || tituloPadraoAnexo(a.tipo) })),
      lista: listaDe(i.lista),
      fotos: Array.from(new Set([capa, ...textos(i.gallery_urls)].filter((u): u is string => !!u && !isVideoUrl(u)))),
      videos: textos(i.gallery_urls).filter(isVideoUrl),
    };
  });
  const posicao = new Map(itens.map((i, n) => [i.id, n]));
  const grupos = groupByCategory(itens.map((i) => ({ ...i, brand_label: i.categoria ?? null, position: posicao.get(i.id)! })), b.vitrine_categories ?? []);
  const catalogo = grupos.map((g) => ({ nome: g.name, ids: g.items.map((i) => i.id) }));
  const caixaCatalogo = (c: Caixa) => c.box_type === "product" || (c.box_type === "custom" && cfg(c).action === "vitrine");
  const catalogoLigado = caixas.find((c) => caixaCatalogo(c) && !cfg(c).categoria?.trim()) ?? caixas.find(caixaCatalogo);
  // Dono que desligou o botão do catálogo de propósito não ganha a aba, mas os itens seguem na página inicial.
  const abaCatalogo = itens.length > 0 && (!!catalogoLigado || !todas.some(caixaCatalogo));

  /* início: primeiro o que o dono pôs em destaque, depois um de cada categoria, depois a ordem do catálogo */
  const existe = (id: string) => itens.some((i) => i.id === id);
  const catExiste = (id: string) => id.startsWith("cat:") && catalogo.some((g) => g.nome === id.slice(4));
  const itensHome = todas.map((c) => (c.config as { itensHome?: unknown } | null)?.itensHome).find((x) => Array.isArray(x));
  const doDono = lerAjustes(cru).inicio?.filter((id) => existe(id) || catExiste(id)) ?? null;
  const escolhidos = doDono ?? [...destaques.filter((x) => x.t === "item" || x.t === "item_bolinha").map((x) => x.id ?? ""), ...textos(itensHome)].filter((id) => existe(id) || catExiste(id));
  const variados = catalogo.length > 1 ? catalogo.flatMap((g) => g.ids.filter((id) => itens.find((i) => i.id === id)?.fotos.length).slice(0, 1)) : [];
  const ordem = Array.from(new Set([...escolhidos, ...variados, ...itens.map((i) => i.id)]));
  const home = doDono?.length ? doDono : abaCatalogo ? ordem.slice(0, Math.max(7, Math.min(escolhidos.length, 12))) : ordem;

  /* cardápio */
  const cxCardapio = comAcao("cardapio")[0];
  const secoes = cxCardapio ? lerSecoes(cxCardapio.config as never)
    .map((s) => ({ id: s.id, nome: s.nome.trim(), pratos: s.itens.filter((i) => i.nome.trim()).map((i) => ({ id: i.id, nome: i.nome.trim(), descricao: i.descricao?.trim() || null, foto: i.foto || null, preco: i.preco ?? null })) }))
    .filter((s) => s.pratos.length > 0) : [];
  const pdfs = cxCardapio ? lerPdfs(cxCardapio.config as never).map((p) => ({ url: p.url, nome: (p as { titulo?: string; nome?: string }).titulo?.trim() || (p as { nome?: string }).nome?.trim() || "Cardápio em PDF" })) : [];

  /* contatos e links, na ordem do painel */
  const links: LinkMarca[] = [];
  const enderecos: Dados["enderecos"] = [];
  const janelas: Janela[] = ((cru?.horarios ?? []) as Janela[]).filter((h) => lerHorario(h)).map((h) => ({ ...lerHorario(h)!, feriado: !!h.feriado }));
  for (const c of caixas) {
    const k = cfg(c);
    if (c.box_type !== "custom") continue;
    if (k.action === "endereco") {
      const texto = k.url?.trim() || b.address?.trim();
      if (texto) enderecos.push({ id: c.id, nome: rotulo(c) || "Endereço", texto });
      const h = lerHorario(k.horario);
      if (h && janelas.length === 0) janelas.push(h);
    } else if (k.action === "avaliar" && urlSegura(k.url)) links.push({ id: `link:${c.id}`, nome: rotulo(c) || "Avalie no Google", url: urlSegura(k.url)!, tipo: "avaliar", rede: null });
    else if (k.action === "link" && k.url?.trim()) {
      const url = k.url.trim();
      if (/^tel:/i.test(url)) links.push({ id: `link:${c.id}`, nome: rotulo(c) || "Ligar", url, tipo: "fone", rede: null });
      else if (/^mailto:/i.test(url)) links.push({ id: `link:${c.id}`, nome: rotulo(c) || "E-mail", url, tipo: "email", rede: null });
      else if (urlSegura(url)) {
        const rede = redeDoLink(url);
        links.push({ id: `link:${c.id}`, nome: rede ? nomeDaRede(rede) : rotulo(c) || "Link", url: urlSegura(url)!, tipo: rede ? "rede" : /\bsite\b/i.test(rotulo(c)) ? "site" : "link", rede });
      }
    }
  }
  if (enderecos.length === 0 && b.address?.trim()) enderecos.push({ id: "marca", nome: "Endereço", texto: b.address.trim() });
  if (!links.some((l) => l.tipo === "site") && urlSegura(b.contact_site ?? undefined)) links.push({ id: "site", nome: "Site", url: urlSegura(b.contact_site!)!, tipo: "site", rede: null });
  const tel = fone(b.contact_phone);
  if (tel && !links.some((l) => l.tipo === "fone")) links.push({ id: "ligar", nome: "Ligar", url: `tel:${tel}`, tipo: "fone", rede: null });

  const urlZap = comAcao("whatsapp").map((c) => cfg(c).url?.trim()).find(Boolean) ?? null;
  const whatsapp = b.contact_whatsapp?.trim() || (urlZap && !/^https?:/i.test(urlZap) ? urlZap : null);

  /* vouchers: só com o botão ligado. O link direto de um voucher (?v=) abre mesmo assim. */
  const ofereceVouchers = temVouchers && (comAcao("cupom").length > 0 || destaques.some((x) => x.t === "voucher"));
  const vouchers = (temVouchers ? vouchersRes.data ?? [] : []).filter((v) => ofereceVouchers || v.id === slugVoucher).map((v) => ({
    id: v.id,
    titulo: v.title,
    descricao: v.description?.trim() || null,
    foto: fotosTrocadas[v.id] ?? v.image_url ?? null,
    etiqueta: v.badge?.trim() || (v.show_discount ? descontoCurto(v) : null),
    janela: rotuloJanela(v),
    soFas: !!v.apenas_fas,
    dias: v.expires_hours ? Math.max(1, Math.round(v.expires_hours / 24)) : null,
    total: v.quantity_total,
    restam: v.quantity_total == null ? null : Math.max(0, v.quantity_total - (v.quantity_claimed ?? 0)),
  }));

  const g = giftRes.data;
  const giftLigado = !!g?.enabled && !gratis && !!b.contact_whatsapp && (caixas.some((c) => c.box_type === "campaign") || comAcao("gift").length > 0);
  const minimo = g ? Math.max(1, Math.ceil(g.min_value_cents / 100)) : 0;
  const reserva = comAcao("reserva").length > 0 ? ((reservaRes.data as Dados["reserva"]) ?? null) : null;
  const clube = clubeRes.data as { ativo?: boolean; nome?: string; usos_mes?: number; dias?: number[]; regras?: string | null } | null;
  const pontos = pontosRes.data as { ativo?: boolean } | null;
  const premios = ((premiosRes.data ?? []) as { nome: string; pontos: number }[]);
  const r = resumo.data as { fas?: number; avaliacoes?: number; nota?: number | string | null } | null;
  const cxSobre = caixas.find((c) => c.box_type === "content");
  const nomeSobre = cxSobre ? cfg(cxSobre).label?.trim() ?? "" : "";
  const pergunta = b.hero_question?.trim() || null;
  const mesa = !!reserva || !!cxCardapio || /fome/i.test(pergunta ?? "");
  const midia = [...textos(b.story_photos)];
  let diferenciais = ((Array.isArray(b.differentials_cards) ? b.differentials_cards : []) as { title?: string; description?: string }[]).filter((c) => c?.title?.trim()).map((c) => ({ titulo: c.title!.trim(), texto: c.description?.trim() || null }));
  if (diferenciais.length === 0 && b.differentials) diferenciais = b.differentials.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((titulo) => ({ titulo, texto: null }));

  return {
    id: b.id, nome: b.name, slug: b.slug, logo: b.logo_url, gratis, mesa, pergunta,
    nomeNaFoto: mesa || itens.filter((i) => i.sobre).length * 2 > itens.length,
    frase: b.share_description?.trim() || null,
    capa: b.share_image_url || b.vitrine_cover_url || b.vitrine_cover_urls?.[0] || b.logo_url,
    agente: temIa ? agenteRes.data?.agent_name?.trim() || "Orbi" : null,
    perguntas: textos(agenteRes.data?.suggested_questions).slice(0, 4),
    whatsapp, urlWhatsapp: urlZap && /^https?:/i.test(urlZap) ? urlZap : null,
    enderecos, links,
    sobre: b.about_business?.trim() || b.brand_voice_summary?.trim() || null,
    nomeSobre: /^sobre|site/i.test(nomeSobre) ? "Sobre" : nomeSobre && nomeSobre.length <= 8 ? nomeSobre : mesa ? "A casa" : "Sobre",
    fotosSobre: midia.filter((u) => !isVideoUrl(u)), videosSobre: midia.filter(isVideoUrl),
    diferenciais,
    pagamentos: textos(b.payment_methods).map((p) => PAGAMENTO[p] ?? p),
    horario: situacao(janelas),
    nota: r?.nota == null || !r.avaliacoes ? null : Number(r.nota),
    avaliacoes: r?.avaliacoes ?? 0,
    fas: r?.fas ?? 0,
    depoimentos: ((avaliacoes.data ?? []) as { id: string; nome: string | null; nota: number; comentario: string | null }[]).filter((a) => a.comentario?.trim()).slice(0, 5).map((a) => ({ id: a.id, nome: a.nome ?? "Cliente", nota: a.nota, texto: a.comentario!.trim() })),
    delivery: appsAtivos(comAcao("delivery").map((c) => cfg(c).apps)[0]).flatMap((a) => { const url = linkDoApp(a); return url ? [{ id: a.id, nome: a.id === "whatsapp" ? "WhatsApp" : a.id === "proprio" ? "Site da loja" : appPorId(a.id)!.nome, url }] : []; }),
    materiais: lerMateriais(comAcao("materiais")[0]?.config as never).map((m) => ({ id: m.id, titulo: m.titulo.trim() || "Material", descricao: m.descricao.trim(), url: m.url, contato: m.acesso === "contato" })),
    itens, catalogo, abaCatalogo, home,
    pilulas: doDono ? [] : textos(cru?.pilulas).filter(existe),
    nomeCatalogo: (() => { const n = catalogoLigado && !cfg(catalogoLigado).categoria ? cfg(catalogoLigado).label?.trim() ?? "" : ""; return n && n.length <= 10 ? n : "Catálogo"; })(),
    tituloCatalogo: b.catalog_title?.trim() || null,
    textoCatalogo: b.catalog_subtitle?.trim() || null,
    secoes, pdfs, temCardapio: secoes.length > 0 || pdfs.length > 0,
    vouchers, ofereceVouchers: ofereceVouchers && vouchers.length > 0,
    fidelidade: clube?.ativo || pontos?.ativo ? { nome: (clube?.ativo && clube.nome?.trim()) || "Fidelidade", usos: clube?.ativo ? clube.usos_mes ?? null : null, regras: (clube?.ativo && clube.regras?.trim()) || null, premios: pontos?.ativo ? premios : [] } : null,
    gift: giftLigado && g ? {
      fotos: Array.from(new Set([g.art_url, ...textos(g.art_urls)].filter((u): u is string => !!u))),
      minimo,
      valores: ((g.suggested_values ?? []) as number[]).filter((v) => v >= minimo).sort((x, y) => x - y).slice(0, 6),
      livre: g.allow_custom_value !== false,
    } : null,
    reserva,
    ajustes: lerAjustes(cru),
    edicao: dono ? {
      caixas: todas.filter((c) => c.box_type !== "hero").map((c) => ({ id: c.id, tipo: c.box_type, acao: cfg(c).action ?? "", nome: rotulo(c), url: cfg(c).url ?? "", ativa: c.is_active, posicao: c.position, config: (c.config ?? {}) as Record<string, unknown> })),
      horarios: janelas, endereco: b.address, sobre: b.about_business ?? "", cards: (Array.isArray(b.differentials_cards) ? b.differentials_cards : []) as { icon?: string; title: string; description?: string }[], fotos: textos(b.story_photos),
    } : null,
  };
}
