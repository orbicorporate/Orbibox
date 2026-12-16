"use client";

import { useArrastarOrdem } from "@/hooks/useArrastarOrdem";

import { parsePreco, precoParaCampo } from "@/lib/preco";
import { conferirSalvo } from "@/components/ui/AvisoSalvar";
import Link from "next/link";
import { coresDosCards } from "@/lib/paletaCards";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gravarFlag, useFlag } from "@/lib/useFlag";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { NovoItemPassos } from "./NovoItemPassos";
import { GalleryUpload } from "@/components/ui/GalleryUpload";
import { HelperText } from "@/components/ui/HelperText";
import { PALETTE_GROUPS, SIZE_LABEL, colorOf, sizeOf, titleFontSize, COVER_RATIO_BY_SIZE, formatPrice, resumoCard, PRICE_TYPE_LABEL, isVideoUrl, type BoxSize, type PriceType } from "@/lib/showcase";
import { isoToDatetimeLocal, datetimeLocalToIso } from "@/lib/utils";
import { OrbiWorking } from "@/components/orbi/OrbiWorking";
import { RATIOS } from "@/components/ui/ImageCropModal";
import { MiniTour } from "@/components/tour/MiniTour";
import { InspireModal } from "./InspireModal";
import { VITRINE_THEMES } from "@/lib/vitrineThemes";
import type { InspireThemeData } from "@/lib/inspirePhotos";
import { useDialogs } from "@/hooks/useDialogs";
import { vimPeloOrbibox, whatsappLink } from "@/lib/track";
import { OrbiInsightCard, OrbiInsightHeader, OrbiInsightMessage, OrbiSparkleMini, orbiInsightCtaClass } from "@/components/orbi/OrbiInsightCard";
import { OrbiSimbolo } from "@/components/orbi/OrbiSimbolo";
import { TrazerItens } from "@/components/ui/TrazerItens";
import { avisoDoEnvio, enviarAoCardapio, enviarAoCatalogo, pratosDoCardapio } from "@/lib/cardapioSync";

type BrandColor = { hex: string; role?: string };

type Item = {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  price_type: string;
  price_max: number | null;
  duracao?: string | null;
  image_url: string | null;
  image_is_placeholder: boolean;
  gallery_urls: string[];
  gallery_ratio: string | null;
  photo_format: string | null;
  brand_label: string | null;
  position: number;
  status: string;
  layout_size: string;
  box_color: string;
  footer_color: string | null;
  box_style: string;
  title_placement: string;
  ai_optimized: boolean;
  link_kind: string | null;
  target_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  highlights: string[] | null;
  orbi_hook: string | null;
};

/** Formatos desenhados como miniatura, para escolher pelo olho e não pela palavra. */
const FORMA: Record<BoxSize, string> = {
  destaque: "h-5 w-10",
  largo: "h-3 w-10",
  medio: "h-6 w-5",
  alto: "h-9 w-5",
};
/** Cada formato tem a sua cor, para reconhecer de relance. */
const FORMA_COR: Record<BoxSize, string> = { destaque: "#FF7A3D", largo: "#3B82F6", medio: "#1FA855", alto: "#8758BE" };

// A foto de capa preenche o box na grade, então ela segue o formato do box,
// não uma escolha própria. Largo e Destaque são baixinhos (paisagem), Alto é
// bem vertical (retrato), Médio fica perto de quadrado.


export function ShowcaseBuilder({
  items: initial,
  slug,
  businessId,
  businessName,
  brandColors = [],
  initialCategories = [],
  initialCoverUrl = null,
  whatsapp = null,
  initialCatalogTitle = null,
  initialCatalogSubtitle = null,
  introSeen = false,
  inspirePhotos = {},
  initialLeadTop = false,
  siteSalvo = null,
  abrirNovo = false,
  abrirNovaCategoria = false,
  abrirInspire = false,
  semFoto = 0,
  editarId = null,
  categoriaNovo = null,
  abrirCapa = false,
  temCardapio = false,
  destaquesHomeIniciais = [],
  homeBoxId = null,
  homeBoxConfig = {},
}: {
  items: Item[];
  slug: string;
  businessId: string;
  businessName: string;
  brandColors?: BrandColor[];
  initialCategories?: string[];
  initialCoverUrl?: string[] | null;
  whatsapp?: string | null;
  initialCatalogTitle?: string | null;
  initialCatalogSubtitle?: string | null;
  introSeen?: boolean;
  inspirePhotos?: Record<string, InspireThemeData>;
  initialLeadTop?: boolean;
  /** Site informado no cadastro: já vem preenchido na importação. */
  siteSalvo?: string | null;
  /** Veio do atalho "Capa" do checklist: abre os ajustes já rolando até a capa. */
  abrirCapa?: boolean;
  /** Veio de um atalho "Adicionar item agora": já abre um item novo. */
  abrirNovo?: boolean;
  abrirNovaCategoria?: boolean;
  abrirInspire?: boolean;
  semFoto?: number;
  /** Abre já editando este item (vindo do lápis na página pública). */
  editarId?: string | null;
  /** Categoria em que o item novo já nasce (vem do passo a passo). */
  categoriaNovo?: string | null;
  /** O negócio tem Cardápio ativo: libera passar itens entre os dois. */
  temCardapio?: boolean;
  destaquesHomeIniciais?: { t: "voucher" | "item" | "botao" | "item_bolinha"; id: string; p?: number }[];
  homeBoxId?: string | null;
  homeBoxConfig?: Record<string, unknown>;
}) {
  const router = useRouter();
  const supabase = createClient();
  const { confirm, prompt, alert: alertDialog, DialogRenderer } = useDialogs();
  const [items, setItems] = useState<Item[]>(initial);
  // Trazer pratos do Cardápio para o Catálogo.
  // + ao lado da categoria: pergunta se cria item novo ou escolhe entre os que já existem.
  const [opcaoCat, setOpcaoCat] = useState<{ nome: string; escolhendo: boolean } | null>(null);
  const [trazendo, setTrazendo] = useState<{ carregando: boolean; pratos: { nome: string; descricao: string; preco: number | null; foto: string | null; categoria: string }[] } | null>(null);
  const [avisoTroca, setAvisoTroca] = useState<string | null>(null);
  const [leadTop, setLeadTop] = useState(initialLeadTop);
  async function toggleLeadTop() {
    const next = !leadTop;
    setLeadTop(next);
    conferirSalvo(await supabase.from("businesses").update({ vitrine_lead_top: next }).eq("id", businessId));
  }
  // Destaques da página inicial (carrossel). Guarda a lista inteira para preservar vouchers e botões.
  const [destaquesHome, setDestaquesHome] = useState(destaquesHomeIniciais);
  // O item aparece na página inicial de dois jeitos: no carrossel de destaques ou na grade "Itens da página inicial".
  // A coroa considera os dois, e Tirar remove dos dois.
  const [configHome, setConfigHome] = useState(homeBoxConfig);
  const selecaoGrade = (() => {
    const salva = Array.isArray(configHome.itensHome) ? (configHome.itensHome as string[]) : [];
    if (salva.length > 0) return salva;
    const pub = items.filter((i) => i.status === "published").sort((a, b) => a.position - b.position);
    const capas = pub.filter((i) => !i.brand_label?.trim());
    if (capas.length === 0 && new Set(pub.map((i) => i.brand_label?.trim()).filter(Boolean)).size >= 2) return [];
    return (capas.length > 0 ? capas : pub).slice(0, 12).map((i) => i.id);
  })();
  const itemEmDestaque = (id: string) => destaquesHome.some((d) => d.t === "item" && d.id === id) || selecaoGrade.includes(id);
  async function alternarDestaque(itemId: string) {
    if (!itemEmDestaque(itemId)) {
      const anterior = destaquesHome;
      const proximo = [...destaquesHome, { t: "item" as const, id: itemId }];
      setDestaquesHome(proximo);
      const res = await supabase.from("businesses").update({ home_destaques: proximo }).eq("id", businessId);
      conferirSalvo(res);
      if (res.error) setDestaquesHome(anterior);
      return;
    }
    // Tirar: sai do carrossel e da grade.
    if (destaquesHome.some((d) => d.t === "item" && d.id === itemId)) {
      const anterior = destaquesHome;
      const proximo = destaquesHome.filter((d) => !(d.t === "item" && d.id === itemId));
      setDestaquesHome(proximo);
      const res = await supabase.from("businesses").update({ home_destaques: proximo }).eq("id", businessId);
      conferirSalvo(res);
      if (res.error) { setDestaquesHome(anterior); return; }
    }
    if (selecaoGrade.includes(itemId) && homeBoxId) {
      let nova = selecaoGrade.filter((id) => id !== itemId);
      // Home sem nenhum item voltaria ao automático e o item reapareceria: completa com os primeiros do Catálogo.
      if (nova.length === 0) nova = items.filter((i) => i.status === "published" && i.id !== itemId).sort((a, b) => a.position - b.position).slice(0, 12).map((i) => i.id);
      const anteriorCfg = configHome;
      const cfg = { ...configHome, itensHome: nova };
      setConfigHome(cfg);
      const res = await supabase.from("smart_boxes").update({ config: cfg }).eq("id", homeBoxId).select("id");
      if (res.error || (res.data?.length ?? 0) === 0) { setConfigHome(anteriorCfg); conferirSalvo({ error: res.error ?? true }); return; }
      conferirSalvo(res);
    }
  }

  // Âncora de rolagem: ao salvar algo que muda o layout (trocar categoria
  // move o card pra outra seção, trocar preço muda a altura do card), o
  // iPhone não compensa a rolagem e a página "pula". Guardamos a posição
  // do elemento tocado antes e corrigimos a rolagem depois de renderizar,
  // pra ele continuar exatamente embaixo do dedo.
  const lastTapRef = useRef<Element | null>(null);
  const scrollAnchorRef = useRef<{ el: Element; top: number; id: string; cardTop: number } | null>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => { lastTapRef.current = e.target as Element; };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, []);
  useLayoutEffect(() => {
    const a = scrollAnchorRef.current;
    if (!a) return;
    scrollAnchorRef.current = null;
    // Se o card foi remontado (mudou de seção), o botão tocado não existe
    // mais: aí ancora pelo próprio card.
    const card = document.getElementById(`item-${a.id}`);
    const diff = a.el.isConnected
      ? a.el.getBoundingClientRect().top - a.top
      : card ? card.getBoundingClientRect().top - a.cardTop : 0;
    if (Math.abs(diff) > 1) window.scrollBy(0, diff);
  }, [items]);
  const [coverUrls, setCoverUrls] = useState<string[]>(initialCoverUrl ?? []);
  const [editingId, setEditingId] = useState<string | null>(editarId);
  useEffect(() => {
    if (!editarId) return;
    const t = setTimeout(() => document.getElementById(`item-${editarId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    return () => clearTimeout(t);
  }, [editarId]);
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [catalogTitle, setCatalogTitle] = useState(initialCatalogTitle ?? "");
  const [catalogSubtitle, setCatalogSubtitle] = useState(initialCatalogSubtitle ?? "");
  const [introDone, setIntroDone] = useState(introSeen);

  async function finishIntro() {
    if (introDone) return;
    setIntroDone(true);
    await supabase.from("businesses").update({ vitrine_intro_seen: true }).eq("id", businessId);
  }

  async function saveCatalogTexts() {
    conferirSalvo(await supabase.from("businesses").update({
      catalog_title: catalogTitle.trim() || null,
      catalog_subtitle: catalogSubtitle.trim() || null,
    }).eq("id", businessId));
  }
  // Aba de paleta ativa no editor de cor. "Marca" só existe se a Orbi já
  // extraiu cores no DNA da marca (onboarding), senão começa no Padrão.
  const [paletteTab, setPaletteTab] = useState<string>(brandColors.length > 0 ? "Marca" : "Padrão");
  const [arranging, setArranging] = useState(false);
  const [creating, setCreating] = useState(false);
  // Item novo cadastrado em passos (uma pergunta por vez). null = nenhum aberto.
  const [guiadoId, setGuiadoId] = useState<string | null>(null);
  const [improving, setImproving] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showInspire, setShowInspire] = useState(abrirInspire);
  const [showEstilo, setShowEstilo] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const [ajustesAbertos, setAjustesAbertos] = useState(abrirCapa);
  const [avisoDesfazer, setAvisoDesfazer] = useState<string | null>(null);
  const avisoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const estiloOk = useFlag(`vitrine_estilo_${businessId}`);

  // Fecha o menu "Mais" ao tocar fora dele.
  useEffect(() => {
    if (!menuAberto) return;
    function fora(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuAberto(false);
    }
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [menuAberto]);

  // Aviso com "Desfazer" que aparece só depois de uma ação grande e some sozinho.
  function mostrarAviso(texto: string) {
    if (avisoTimer.current) clearTimeout(avisoTimer.current);
    setAvisoDesfazer(texto);
    avisoTimer.current = setTimeout(() => setAvisoDesfazer(null), 7000);
  }

  function abrirAjustes() {
    setAjustesAbertos(true);
    requestAnimationFrame(() => document.getElementById("vitrine-ajustes")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const [showCoverExample, setShowCoverExample] = useState(false);
  const [applyingPalette, setApplyingPalette] = useState<string | null>(null);
  const [currentBrandColors, setCurrentBrandColors] = useState<BrandColor[]>(brandColors);

  // Aplica uma paleta na vitrine inteira: salva como paleta da marca E
  // re-pinta os itens existentes (itens com foto recebem cor no rodapé;
  // itens sem foto recebem cor de fundo). Distribui as cores alternando pra
  // não ficar tudo igual.
  async function aplicarPaleta(paletteId: string, cores: BrandColor[]) {
    if (applyingPalette || cores.length === 0) return;
    setApplyingPalette(paletteId);
    snapshot();
    gravarFlag(`vitrine_estilo_${businessId}`);

    // Cores utilizáveis: as vivas da marca primeiro, depois as escuras (sem branco e cinza).
    const usaveis = coresDosCards(cores.map((c) => c.hex)).map((hex) => ({ hex }));

    const updates = items.map((item, idx) => {
      const cor = usaveis[idx % usaveis.length].hex;
      // Com foto: pinta o rodapé. Sem foto: pinta o box.
      return item.image_url
        ? { id: item.id, footer_color: cor }
        : { id: item.id, box_color: cor };
    });

    setItems((prev) =>
      prev.map((item, idx) => {
        const cor = usaveis[idx % usaveis.length].hex;
        return item.image_url ? { ...item, footer_color: cor } : { ...item, box_color: cor };
      })
    );
    // As cores da marca nunca são trocadas por uma paleta pronta: assim "Sua marca"
    // continua na lista pra voltar quando quiser. Só os itens ganham as novas cores.
    if (paletteId === "orbi") setCurrentBrandColors(cores);

    await Promise.all([
      ...(paletteId === "orbi" ? [supabase.from("businesses").update({ brand_colors: cores }).eq("id", businessId)] : []),
      ...updates.map((u) =>
        supabase
          .from("content_items")
          .update("footer_color" in u ? { footer_color: u.footer_color } : { box_color: u.box_color })
          .eq("id", u.id)
      ),
    ]);
    setApplyingPalette(null);
    mostrarAviso("Paleta aplicada");
  }
  const [importUrl, setImportUrl] = useState(siteSalvo ?? "");
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [proposta, setProposta] = useState<{ siteType: string; motivo: string | null; imported: number; semFoto: number } | null>(null);
  const [insights, setInsights] = useState<string[] | null>(null);
  const [insightIdx, setInsightIdx] = useState(0);
  const [generatingInsight, setGeneratingInsight] = useState(false);

  // Histórico de estados anteriores da vitrine, permite desfazer a última
  // ação (edição, exclusão, criação, reorganização, importação, etc.) e
  // também dá segurança pra "Renovar catálogo", que apaga tudo de uma vez.
  type Snapshot = { items: Item[]; categories: string[]; coverUrls: string[] };
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [undoing, setUndoing] = useState(false);

  function snapshot() {
    setHistory((h) => [
      ...h.slice(-19),
      { items: items.map((i) => ({ ...i })), categories: [...categories], coverUrls: [...coverUrls] },
    ]);
  }

  async function undo() {
    if (history.length === 0 || undoing) return;
    setUndoing(true);
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setEditingId(null);

    const prevIds = new Set(prev.items.map((i) => i.id));
    const currIds = new Set(items.map((i) => i.id));
    const toInsert = prev.items.filter((i) => !currIds.has(i.id));
    const toDelete = items.filter((i) => !prevIds.has(i.id));
    const toUpdate = prev.items.filter((i) => {
      if (!currIds.has(i.id)) return false;
      const atual = items.find((c) => c.id === i.id);
      return atual && JSON.stringify(atual) !== JSON.stringify(i);
    });

    try {
      await Promise.all([
        ...toInsert.map((i) =>
          supabase.from("content_items").insert({
            id: i.id,
            business_id: businessId,
            type: (i as unknown as { type?: string }).type ?? "product",
            title: i.title,
            description: i.description,
            price: i.price,
            price_type: i.price_type,
            price_max: i.price_max,
            duracao: i.duracao ?? null,
            image_url: i.image_url,
            image_is_placeholder: i.image_is_placeholder,
            gallery_urls: i.gallery_urls,
            gallery_ratio: i.gallery_ratio,
            photo_format: i.photo_format,
            brand_label: i.brand_label,
            position: i.position,
            status: i.status,
            layout_size: i.layout_size,
            box_color: i.box_color,
            box_style: i.box_style,
            ai_optimized: i.ai_optimized,
            link_kind: i.link_kind,
            target_url: i.target_url,
            highlights: i.highlights,
            orbi_hook: i.orbi_hook,
          })
        ),
        ...toDelete.map((i) => supabase.from("content_items").delete().eq("id", i.id)),
        ...toUpdate.map((i) =>
          supabase
            .from("content_items")
            .update({
              title: i.title,
              description: i.description,
              price: i.price,
              price_type: i.price_type,
              price_max: i.price_max,
              duracao: i.duracao ?? null,
              image_url: i.image_url,
              image_is_placeholder: i.image_is_placeholder,
              gallery_urls: i.gallery_urls,
              gallery_ratio: i.gallery_ratio,
              photo_format: i.photo_format,
              brand_label: i.brand_label,
              position: i.position,
              status: i.status,
              layout_size: i.layout_size,
              box_color: i.box_color,
              box_style: i.box_style,
              ai_optimized: i.ai_optimized,
              link_kind: i.link_kind,
              target_url: i.target_url,
              highlights: i.highlights,
              orbi_hook: i.orbi_hook,
            })
            .eq("id", i.id)
        ),
        JSON.stringify(prev.categories) !== JSON.stringify(categories)
          ? supabase.from("businesses").update({ vitrine_categories: prev.categories }).eq("id", businessId)
          : Promise.resolve(),
        JSON.stringify(prev.coverUrls) !== JSON.stringify(coverUrls)
          ? supabase.from("businesses").update({ vitrine_cover_urls: prev.coverUrls }).eq("id", businessId)
          : Promise.resolve(),
      ]);
    } finally {
      setItems(prev.items);
      setCategories(prev.categories);
      setCoverUrls(prev.coverUrls);
      setUndoing(false);
    }
  }

  async function renovarVitrine() {
    if (items.length === 0 && categories.length === 0 && coverUrls.length === 0) return;
    if (
      !(await confirm({
        title: "Renovar catálogo",
        message: "Isso apaga todos os itens, categorias e a capa do seu catálogo, pra você recomeçar do zero. Dá pra desfazer logo em seguida se mudar de ideia.",
        confirmLabel: "Renovar",
        danger: true,
      }))
    )
      return;
    snapshot();
    const ids = items.map((i) => i.id);
    setEditingId(null);
    setItems([]);
    setCategories([]);
    setCoverUrls([]);
    setProposta(null);
    setInsights(null);
    await Promise.all([
      ids.length > 0 ? supabase.from("content_items").delete().in("id", ids) : Promise.resolve(),
      supabase.from("businesses").update({ vitrine_categories: [], vitrine_cover_urls: [] }).eq("id", businessId),
    ]);
  }

  async function generateInsights() {
    setGeneratingInsight(true);
    try {
      const res = await fetch("/api/vitrine-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId }),
      });
      const data = await res.json();
      if (Array.isArray(data.insights) && data.insights.length > 0) {
        setInsights(data.insights);
        setInsightIdx(0);
      }
    } finally {
      setGeneratingInsight(false);
    }
  }

  function nextInsight() {
    if (!insights) return;
    setInsightIdx((i) => (i + 1) % insights.length);
  }

  const ordered = [...items].sort((a, b) => a.position - b.position);
  const publishedCount = items.filter((i) => i.status === "published").length;

  // Passo a passo de quem está começando.
  const [avisarNovidade, setAvisarNovidade] = useState<{ titulo: string; quantos: number } | null>(null);

  // Categorias que já existem em algum item, mesmo que ainda não estejam na
  // lista persistida (compatibilidade com categorias criadas do jeito antigo).
  const itemCategoryNames = Array.from(new Set(ordered.map((i) => i.brand_label?.trim()).filter((v): v is string => !!v)));
  const allCategoryNames = Array.from(new Set([...categories, ...itemCategoryNames]));
  const uncategorized = ordered.filter((i) => !i.brand_label?.trim());
  // Mesma ordem da página pública: sem categoria no topo, depois as categorias.

  function patch(id: string, fields: Partial<Item>) {
    setItems((p) => p.map((i) => (i.id === id ? { ...i, ...fields } : i)));
  }

  async function save(id: string, fields: Partial<Item>) {
    const card = document.getElementById(`item-${id}`);
    const tapped = lastTapRef.current;
    const anchor = tapped && card?.contains(tapped) ? tapped : card;
    if (anchor && card) {
      scrollAnchorRef.current = { el: anchor, top: anchor.getBoundingClientRect().top, id, cardTop: card.getBoundingClientRect().top };
    }
    snapshot();
    patch(id, fields);
    const res = await supabase.from("content_items").update(fields).eq("id", id);
    conferirSalvo(res);
  }

  async function saveCategories(next: string[]) {
    setCategories(next);
    conferirSalvo(await supabase.from("businesses").update({ vitrine_categories: next }).eq("id", businessId));
  }

  // Move uma categoria pra cima/baixo na ordem em que aparecem na vitrine.
  // "Destaques" (itens sem categoria) fica sempre por último e não se move.
  async function moveCategory(name: string, dir: -1 | 1) {
    if (name === "Destaques") return;
    // Garante que todos os nomes reais estejam na lista ordenável.
    const nomesReais = allCategoryNames.slice();
    const idx = nomesReais.indexOf(name);
    const alvo = idx + dir;
    if (idx < 0 || alvo < 0 || alvo >= nomesReais.length) return;
    snapshot();
    const next = nomesReais.slice();
    [next[idx], next[alvo]] = [next[alvo], next[idx]];
    await saveCategories(next);
  }

  // Depois de arrastar: dentro de cada categoria, os itens ocupam as mesmas
  // posições de antes, só que na ordem nova.
  async function reordenarItens(ids: string[]) {
    const grupos = new Map<string, Item[]>();
    for (const id of ids) {
      const it = ordered.find((x) => x.id === id);
      if (!it) continue;
      const cat = it.brand_label?.trim() || "";
      grupos.set(cat, [...(grupos.get(cat) ?? []), it]);
    }
    const mudancas: { id: string; position: number }[] = [];
    grupos.forEach((lista) => {
      const posicoes = lista.map((x) => x.position).sort((a, b) => a - b);
      lista.forEach((x, n) => { if (x.position !== posicoes[n]) mudancas.push({ id: x.id, position: posicoes[n] }); });
    });
    if (mudancas.length === 0) return;
    snapshot();
    mudancas.forEach((m) => patch(m.id, { position: m.position }));
    await Promise.all(mudancas.map((m) => supabase.from("content_items").update({ position: m.position }).eq("id", m.id)));
  }

  // Segurar e arrastar: categorias (pelo título) e itens (pelo card).
  const arrastoCats = useArrastarOrdem(allCategoryNames, true, (nova) => { snapshot(); saveCategories(nova); });
  const arrastoItens = useArrastarOrdem(ordered.map((i) => i.id), true, (ids) => reordenarItens(ids));
  const ordemItem = new Map(arrastoItens.ordem.map((id, n) => [id, n]));
  const porOrdem = (lista: Item[]) => [...lista].sort((a, b) => (ordemItem.get(a.id) ?? 0) - (ordemItem.get(b.id) ?? 0));
  const sections = [
    ...(uncategorized.length > 0 ? [{ name: "Destaques", items: porOrdem(uncategorized) }] : []),
    ...arrastoCats.ordem.map((name) => ({ name, items: porOrdem(ordered.filter((i) => (i.brand_label?.trim() ?? "") === name)) })),
  ];

  // Move dentro da própria seção (categoria), que é o que a pessoa vê.
  async function move(item: Item, dir: -1 | 1) {
    const cat = item.brand_label?.trim() || "";
    const irmaos = ordered.filter((i) => (i.brand_label?.trim() || "") === cat);
    const idx = irmaos.findIndex((i) => i.id === item.id);
    const swap = irmaos[idx + dir];
    if (!swap) return;
    snapshot();
    patch(item.id, { position: swap.position });
    patch(swap.id, { position: item.position });
    await Promise.all([
      supabase.from("content_items").update({ position: swap.position }).eq("id", item.id),
      supabase.from("content_items").update({ position: item.position }).eq("id", swap.id),
    ]);
  }

  async function autoArrange() {
    setArranging(true);
    snapshot();
    const porValor = [...ordered].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    const ritmo: BoxSize[] = ["destaque", "medio", "medio", "largo", "medio", "medio"];
    const updates = porValor.map((it, i) => ({ id: it.id, layout_size: ritmo[i % ritmo.length], position: i }));
    setItems((p) =>
      p.map((i) => {
        const u = updates.find((x) => x.id === i.id);
        return u ? { ...i, layout_size: u.layout_size, position: u.position } : i;
      })
    );
    await Promise.all(
      updates.map((u) => supabase.from("content_items").update({ layout_size: u.layout_size, position: u.position }).eq("id", u.id))
    );
    setArranging(false);
    mostrarAviso("Catálogo organizado pela Orbi");
  }

  // "+ Novo item" cria o rascunho na hora (o editor precisa de um id pra
  // subir foto). Se a pessoa fechar sem mexer em nada, o rascunho vazio é
  // apagado sozinho, pra não acumular "Novo item" esquecido na lista.
  const editandoAntes = useRef<string | null>(null);
  const [novosIds, setNovosIds] = useState<string[]>([]);
  useEffect(() => {
    const anterior = editandoAntes.current;
    editandoAntes.current = editingId;
    if (!anterior || anterior === editingId) return;
    const it = items.find((i) => i.id === anterior);
    const intocado =
      it && it.status === "draft" && it.title === "Novo item" && !it.image_url && !it.description?.trim() && it.price == null && (it.box_color ?? "neutro") === "neutro";
    if (!intocado) {
      // Item criado agora e preenchido: nasce Ativo. Ninguém precisa descobrir o rascunho.
      if (it && it.status === "draft" && novosIds.includes(anterior)) {
        setNovosIds((p) => p.filter((x) => x !== anterior));
        setItems((p) => p.map((i) => (i.id === anterior ? { ...i, status: "published" } : i)));
        supabase.from("content_items").update({ status: "published" }).eq("id", anterior).then(() => {});
        setAvisoTroca(`"${it.title}" já está ativo no Catálogo`);
      }
      return;
    }
    setItems((p) => p.filter((i) => i.id !== anterior));
    supabase.from("content_items").delete().eq("id", anterior).then(() => {});
  }, [editingId, items, supabase]); // eslint-disable-line react-hooks/exhaustive-deps

  async function abrirTrazerDoCardapio() {
    setAvisoTroca(null);
    setTrazendo({ carregando: true, pratos: [] });
    const todos = await pratosDoCardapio(supabase, businessId);
    const jaTem = new Set(items.map((i) => (i.title ?? "").trim().toLowerCase()));
    setTrazendo({ carregando: false, pratos: todos.filter((p) => !jaTem.has(p.nome.trim().toLowerCase())) });
  }

  async function trazerDoCardapio(chaves: string[]) {
    const escolhidos = (trazendo?.pratos ?? []).filter((p) => chaves.includes(p.nome));
    const r = await enviarAoCatalogo(supabase, businessId, escolhidos);
    setTrazendo(null);
    if (r.ok && r.criados?.length) setItems((prev) => [...prev, ...(r.criados as unknown as Item[])]);
    setAvisoTroca(avisoDoEnvio(r, "catálogo"));
  }

  const nomeDaCategoria = (i: Item) => i.brand_label?.trim() || "Destaques";
  /** Itens já prontos que podem ir para a categoria (os que ainda não estão nela, sem rascunho vazio). */
  const existentesParaCategoria = (cat: string) =>
    items.filter((i) => nomeDaCategoria(i) !== cat && !(i.status === "draft" && i.title === "Novo item" && !i.image_url));

  function aoTocarMais(cat: string) {
    if (existentesParaCategoria(cat).length === 0) { void createItem(cat); return; }
    setOpcaoCat({ nome: cat, escolhendo: false });
  }

  async function moverParaCategoria(ids: string[], cat: string) {
    if (ids.length === 0) return;
    snapshot();
    const antes = items;
    setOpcaoCat(null);
    setItems((p) => p.map((i) => (ids.includes(i.id) ? { ...i, brand_label: cat } : i)));
    const rs = await Promise.all(ids.map((id) => supabase.from("content_items").update({ brand_label: cat }).eq("id", id)));
    if (rs.some((r) => r.error)) {
      setItems(antes);
      mostrarAviso("Não conseguimos mover. Tente de novo.");
      return;
    }
    mostrarAviso(ids.length === 1 ? `1 item agora está em ${cat}` : `${ids.length} itens agora estão em ${cat}`);
  }

  async function createItem(brandLabel: string | null = null, guiado = true) {
    setCreating(true);
    snapshot();
    // Nasce no topo, position mais baixo que tudo que já existe, não no fim da lista.
    const minPos = items.length > 0 ? Math.min(...items.map((i) => i.position)) : 0;
    const { data, error } = await supabase
      .from("content_items")
      .insert({ business_id: businessId, type: "product", title: "Novo item", status: "draft", position: minPos - 1, brand_label: brandLabel })
      .select()
      .single();
    setCreating(false);
    if (!error && data) {
      setItems((p) => [...p, data as Item]);
      setNovosIds((p) => [...p, data.id]);
      if (guiado) { setGuiadoId(data.id); return; }
      setEditingId(data.id);
      setTimeout(() => {
        document.getElementById(`item-${data.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  }

  const novoJaAberto = useRef(false);
  useEffect(() => {
    if (!abrirNovo || novoJaAberto.current) return;
    novoJaAberto.current = true;
    const t = setTimeout(() => {
      createItem(categoriaNovo);
      // Só limpa o ?novo=1 do endereço. Sem navegar: dentro do painel de edição, navegar de novo dava 404.
      const emb = new URLSearchParams(window.location.search).get("embed");
      window.history.replaceState(null, "", emb ? `/admin/vitrine?embed=${emb}` : "/admin/vitrine");
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abrirNovo]);

  // ?novacat=1: vindo do botão + Categoria da folha de destaques, já pergunta o nome da categoria.
  const novaCatJaAberta = useRef(false);
  useEffect(() => {
    if (!abrirNovaCategoria || novaCatJaAberta.current) return;
    novaCatJaAberta.current = true;
    const t = setTimeout(() => {
      void createCategory();
      const emb = new URLSearchParams(window.location.search).get("embed");
      window.history.replaceState(null, "", emb ? `/admin/vitrine?embed=${emb}` : "/admin/vitrine");
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abrirNovaCategoria]);

  // Atalho "Capa": os ajustes já nascem abertos, só falta rolar até o card da capa.
  useEffect(() => {
    if (!abrirCapa) return;
    const t = window.setTimeout(() => document.getElementById("vitrine-capa")?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    return () => window.clearTimeout(t);
  }, [abrirCapa]);

  async function createCategory() {
    const nome = await prompt({ title: "Nome da nova categoria", placeholder: "Ex: Bebidas" });
    if (!nome || !nome.trim()) return;
    const trimmed = nome.trim();
    if (allCategoryNamesRef().includes(trimmed)) {
      await alertDialog(`Já existe uma categoria "${trimmed}".`);
      return;
    }
    snapshot();
    await saveCategories([...categories, trimmed]);
    // A categoria nasce vazia, no fim da lista: rola até ela e já pergunta como colocar itens nela.
    window.setTimeout(() => {
      Array.from(document.querySelectorAll<HTMLElement>("[data-secao]")).find((el) => el.dataset.secao === trimmed)?.scrollIntoView({ behavior: "smooth", block: "start" });
      aoTocarMais(trimmed);
    }, 250);
  }

  // Nome de todas as categorias já conhecidas, usado pra evitar duplicata
  // com erro de digitação, tanto ao criar quanto ao escolher no seletor.
  function allCategoryNamesRef() {
    return Array.from(new Set([...categories, ...items.map((i) => i.brand_label?.trim()).filter((v): v is string => !!v)]));
  }

  async function togglePublish(item: Item) {
    const s = item.status === "published" ? "draft" : "published";
    await save(item.id, { status: s });

    // Publicou algo novo: quem pediu pra ser avisado deveria saber. Mostra
    // um convite pra mandar pra essa lista, com o item como gancho.
    if (s === "published") {
      const supabase = createClient();
      const { data } = await supabase.rpc("lead_segments", { p_business_id: businessId });
      const quantos = ((data as Record<string, unknown[]> | null)?.querem_novidades ?? []).length;
      if (quantos > 0) setAvisarNovidade({ titulo: item.title, quantos });
    }
  }

  async function improveWithOrbi(item: Item) {
    setImproving(item.id);
    try {
      const res = await fetch("/api/improve-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentItemId: item.id }),
      });
      if (res.ok) {
        const { description } = await res.json();
        await save(item.id, { description, ai_optimized: true });
      }
    } finally {
      setImproving(null);
    }
  }

  async function importFromSite(e: React.FormEvent) {
    e.preventDefault();
    if (!importUrl.trim() || importing) return;
    snapshot();
    setImporting(true);
    setImportMsg(null);
    try {
      const res = await fetch("/api/import-site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, url: importUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok || data.imported === 0) {
        setImportMsg({ kind: "err", text: data.error ?? "Não foi possível importar." });
      } else {
        if (Array.isArray(data.ids) && data.ids.length > 0) {
          const { data: novos } = await supabase.from("content_items").select("*").in("id", data.ids);
          if (novos && novos.length > 0) setItems((p) => [...p, ...(novos as Item[])]);
        }
        setProposta({ siteType: data.siteType ?? "institucional", motivo: data.motivo ?? null, imported: data.imported ?? 0, semFoto: data.semFoto ?? 0 });
        setImportUrl("");
        setShowImport(false);
        router.refresh();
      }
    } catch {
      setImportMsg({ kind: "err", text: "Erro de conexão ao importar." });
    } finally {
      setImporting(false);
    }
  }

  async function deleteItem(item: Item) {
    // Sem "tem certeza?": o aviso que aparece embaixo tem Desfazer.
    snapshot();
    setEditingId(null);
    setItems((p) => p.filter((i) => i.id !== item.id));
    const res = await supabase.from("content_items").delete().eq("id", item.id);
    if (!conferirSalvo(res, "Não conseguimos excluir. Tente de novo.")) {
      setItems((p) => [...p, item]);
      return;
    }
    mostrarAviso(`"${item.title}" excluído`);
  }

  async function renameCategory(oldName: string) {
    const novo = await prompt({ title: "Novo nome da categoria", initialValue: oldName === "Destaques" ? "" : oldName, placeholder: "Nome da categoria" });
    if (novo === null) return;
    snapshot();
    const value = novo.trim() || null;
    const ids = ordered.filter((i) => (i.brand_label?.trim() || "Destaques") === oldName).map((i) => i.id);
    setItems((p) => p.map((i) => (ids.includes(i.id) ? { ...i, brand_label: value } : i)));
    await Promise.all(ids.map((id) => supabase.from("content_items").update({ brand_label: value }).eq("id", id)));
    if (value) {
      const next = categories.includes(oldName) ? categories.map((c) => (c === oldName ? value : c)) : [...categories.filter((c) => c !== oldName), value];
      await saveCategories(Array.from(new Set(next)));
    } else if (categories.includes(oldName)) {
      await saveCategories(categories.filter((c) => c !== oldName));
    }
  }

  async function deleteCategory(name: string) {
    const ids = ordered.filter((i) => (i.brand_label?.trim() || "Destaques") === name).map((i) => i.id);
    const msg = ids.length === 0
      ? `Excluir a categoria "${name}"? Ela está vazia.`
      : `Excluir a categoria "${name}" e ${ids.length === 1 ? "seu 1 item" : `seus ${ids.length} itens`}? Dá pra desfazer logo depois.`;
    // Categoria vazia sai sem perguntar; com itens, confirma (apaga junto).
    if (ids.length > 0 && !(await confirm({ title: "Excluir categoria", message: msg, confirmLabel: "Excluir", danger: true }))) return;
    snapshot();
    setItems((p) => p.filter((i) => !ids.includes(i.id)));
    if (ids.length > 0) await Promise.all(ids.map((id) => supabase.from("content_items").delete().eq("id", id)));
    if (categories.includes(name)) await saveCategories(categories.filter((c) => c !== name));
    mostrarAviso(`Categoria "${name}" excluída`);
  }

  return (
    <div className="mt-5 flex flex-col">
      <DialogRenderer />

      {guiadoId && (() => {
        const it = items.find((i) => i.id === guiadoId);
        if (!it) return null;
        return (
          <NovoItemPassos
            item={it}
            businessId={businessId}
            ratio={COVER_RATIO_BY_SIZE[sizeOf(it.layout_size)]}
            categorias={allCategoryNames}
            salvar={(campos) => save(it.id, campos as Partial<Item>)}
            alterar={(campos) => patch(it.id, campos as Partial<Item>)}
            onNovaCategoria={(nome) => { if (!allCategoryNamesRef().includes(nome)) saveCategories([...categories, nome]); }}
            onMelhorar={() => improveWithOrbi(it)}
            melhorando={improving === it.id}
            onVerTudo={() => { setGuiadoId(null); setEditingId(it.id); }}
            onCancelar={() => {
              setGuiadoId(null);
              const intocado = it.title === "Novo item" && !it.image_url && !it.description?.trim() && it.price == null;
              if (!intocado) {
                // Já tem conteúdo: fica Ativo, não escondido em rascunho.
                setNovosIds((p) => p.filter((x) => x !== it.id));
                if (it.status === "draft") { void save(it.id, { status: "published" }); setAvisoTroca(`"${it.title}" já está ativo no Catálogo`); }
                return;
              }
              setItems((p) => p.filter((i) => i.id !== it.id));
              supabase.from("content_items").delete().eq("id", it.id).then(() => {});
            }}
            onConcluir={(publicar) => {
              setNovosIds((p) => p.filter((x) => x !== it.id));
              if (publicar) { void save(it.id, { status: "published" }); setAvisoTroca(`"${it.title}" está ativo no Catálogo`); }
              else setAvisoTroca(`"${it.title}" ficou como rascunho. Toque em Rascunho no card para ativar.`);
              setGuiadoId(null);
            }}
          />
        );
      })()}
      {avisoTroca && <p role="status" className="mb-2 text-[13px] text-text-secondary">{avisoTroca}</p>}
      {opcaoCat && !opcaoCat.escolhendo && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={`Adicionar em ${opcaoCat.nome}`}>
          <button type="button" aria-label="Fechar" onClick={() => setOpcaoCat(null)} className="veu-entra absolute inset-0 bg-black/40" />
          <div className="folha-sobe absolute inset-x-0 bottom-0 mx-auto w-full max-w-[440px] rounded-t-[28px] bg-background-main p-5 pb-8">
            <h3 className="font-[family-name:var(--font-manrope)] text-[20px] font-medium leading-tight">Adicionar em {opcaoCat.nome}</h3>
            <div className="mt-4 flex flex-col gap-2.5">
              <button type="button" onClick={() => { const c = opcaoCat.nome; setOpcaoCat(null); void createItem(c); }} className="rounded-[20px] bg-white p-4 text-left ring-1 ring-black/[0.08] active:scale-[0.99]">
                <span className="block text-[15px] font-medium">Criar item novo</span>
                <span className="mt-0.5 block text-[13px] text-text-secondary">Começa do zero: nome, foto, descrição e preço.</span>
              </button>
              <button type="button" onClick={() => setOpcaoCat({ nome: opcaoCat.nome, escolhendo: true })} className="rounded-[20px] bg-white p-4 text-left ring-1 ring-black/[0.08] active:scale-[0.99]">
                <span className="block text-[15px] font-medium">Escolher itens que já existem</span>
                <span className="mt-0.5 block text-[13px] text-text-secondary">{existentesParaCategoria(opcaoCat.nome).length} {existentesParaCategoria(opcaoCat.nome).length === 1 ? "item pronto" : "itens prontos"} no catálogo. Eles passam para esta categoria.</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {opcaoCat?.escolhendo && (
        <TrazerItens
          titulo={`Escolher para ${opcaoCat.nome}`}
          ajuda={`Marque os itens do catálogo que vão para ${opcaoCat.nome}. Eles saem da categoria onde estão hoje.`}
          itens={existentesParaCategoria(opcaoCat.nome).map((i) => ({ key: i.id, nome: i.title, foto: i.image_url, preco: i.price, categoria: i.brand_label?.trim() ?? "" }))}
          carregando={false}
          rotuloBotao={(n) => (n === 0 ? "Escolha os itens" : n === 1 ? `Mover 1 item para ${opcaoCat.nome}` : `Mover ${n} itens para ${opcaoCat.nome}`)}
          onConfirmar={(ids) => moverParaCategoria(ids, opcaoCat.nome)}
          onFechar={() => setOpcaoCat(null)}
        />
      )}
      {trazendo && (
        <TrazerItens
          titulo="Copiar do cardápio"
          ajuda="Escolha o que vira item do catálogo. É uma cópia: mudar depois num lado não muda o outro. Vai só a foto do card."
          itens={trazendo.pratos.map((p) => ({ key: p.nome, nome: p.nome, foto: p.foto, preco: p.preco, categoria: p.categoria }))}
          carregando={trazendo.carregando}
          rotuloBotao={(n) => (n === 0 ? "Escolha os itens" : n === 1 ? "Trazer 1 item" : `Trazer ${n} itens`)}
          onConfirmar={trazerDoCardapio}
          onFechar={() => setTrazendo(null)}
        />
      )}

      {/* Ação principal visível; o resto fica no menu "Mais". */}
      <div className="relative flex flex-wrap items-center gap-2">
        <button data-guia="novo-item" onClick={() => createItem()} disabled={creating} className="whitespace-nowrap rounded-full bg-button-primary px-5 py-2.5 text-[14px] font-medium text-white disabled:opacity-50">
          + Novo item
        </button>
        <button onClick={() => createCategory()} className="whitespace-nowrap rounded-full border border-divider bg-white px-4 py-2.5 text-[14px] font-medium text-on-background active:scale-[0.98]">
          + Nova categoria
        </button>
        {temCardapio && (
          <button onClick={() => void abrirTrazerDoCardapio()} className="whitespace-nowrap rounded-full border border-divider bg-white px-4 py-2.5 text-[14px] font-medium text-on-background active:scale-[0.98]">
            Puxar do cardápio
          </button>
        )}
        <div ref={menuRef}>
          <button
            onClick={() => setMenuAberto((v) => !v)}
            className="flex items-center gap-1.5 rounded-full border border-divider bg-white px-4 py-2.5 text-[14px] font-medium text-text-secondary"
            aria-expanded={menuAberto}
          >
            Mais
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${menuAberto ? "rotate-180" : ""}`} aria-hidden>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          {menuAberto && (
            <div className="absolute right-0 top-full z-30 mt-2 w-60 max-w-full overflow-hidden rounded-2xl border border-divider bg-white py-1.5 shadow-[0_16px_40px_rgba(17,19,24,0.22)]">
              <button onClick={() => { setMenuAberto(false); setShowImport(true); }} className="block w-full px-4 py-3 text-left text-[14px] text-on-background hover:bg-surface-soft disabled:opacity-40">✦ Importar do site</button>
              <button disabled={arranging || items.length === 0} onClick={() => { setMenuAberto(false); autoArrange(); }} className="block w-full px-4 py-3 text-left text-[14px] text-on-background hover:bg-surface-soft disabled:opacity-40">
                {arranging ? "Organizando…" : "✦ Organizar com a Orbi"}
              </button>
              <button onClick={() => { setMenuAberto(false); abrirAjustes(); }} className="block w-full px-4 py-3 text-left text-[14px] text-on-background hover:bg-surface-soft disabled:opacity-40">Título, capa e novidades</button>
            </div>
          )}
        </div>
        {estiloOk && items.length > 0 && (
          <button onClick={() => setShowEstilo(true)} className="ml-auto flex items-center gap-2 rounded-full px-2 py-2 text-[13px] text-text-secondary active:opacity-60">
            <span className="flex -space-x-1">
              {(currentBrandColors.length ? currentBrandColors : [{ hex: "#E8E8E3" }, { hex: "#111318" }]).slice(0, 3).map((c, i) => (
                <span key={`${c.hex}-${i}`} className="h-4 w-4 rounded-full border border-surface-white shadow-[0_0_0_1px_rgba(17,19,24,0.12)]" style={{ backgroundColor: c.hex }} />
              ))}
            </span>
            Trocar estilo
          </button>
        )}
      </div>

      {showImport && (
        <form onSubmit={importFromSite} className="mt-3 flex flex-col gap-2 rounded-[22px] bg-surface-soft p-4">
          <input
            placeholder="https://seusite.com.br"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            className="rounded-2xl border border-divider bg-surface-white px-4 py-2.5 text-[15px] outline-none focus:border-on-background"
          />
          {importing ? (
            <OrbiWorking label="Lendo seu site…" />
          ) : (
            <button type="submit" className="rounded-full orbi-gradient px-5 py-2.5 text-[13px] font-medium text-on-background">
              ✦ Importar com Orbi
            </button>
          )}
        </form>
      )}
      {importMsg && <p className={`mt-2 text-[13px] ${importMsg.kind === "ok" ? "text-text-secondary" : "text-red-600"}`}>{importMsg.text}</p>}

      {/* Dois blocos lado a lado: estilo e fotos faltando. */}
      {items.length > 0 && (!estiloOk || semFoto >= 3) && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {!estiloOk && (
            <button
              onClick={() => setShowEstilo(true)}
              className="flex flex-col items-start gap-2 rounded-[22px] bg-white p-4 text-left ring-[0.5px] ring-black/10"
            >
              <span className="flex -space-x-1.5">
                {(currentBrandColors.length ? currentBrandColors : [{ hex: "#E8E8E3" }, { hex: "#111318" }]).slice(0, 4).map((c, i) => (
                  <span key={`${c.hex}-${i}`} className="h-6 w-6 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(17,19,24,0.12)]" style={{ backgroundColor: c.hex }} />
                ))}
              </span>
              <span className="text-[14px] font-semibold leading-tight">Estilo</span>
              <span className="text-[12px] text-text-tertiary">Cores e vitrines</span>
            </button>
          )}
          {semFoto >= 3 && (
            <Link
              href="/admin/vitrine/fotos"
              className="flex flex-col items-start gap-2 rounded-[22px] bg-white p-4 text-left ring-[0.5px] ring-black/10"
            >
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-on-background px-1.5 text-[12px] font-semibold text-white">{semFoto}</span>
              <span className="text-[14px] font-semibold leading-tight">Sem foto</span>
              <span className="text-[12px] text-text-tertiary">Escolher da galeria</span>
            </Link>
          )}
        </div>
      )}

      {avisarNovidade && (
        <div className="orbi-card-light relative mb-4 flex items-center gap-3 overflow-hidden rounded-[22px] p-4">
          <OrbiSimbolo size={36} className="relative" />
          <div className="relative min-w-0 flex-1">
            <p className="text-[14px] font-semibold leading-tight">
              {avisarNovidade.quantos} {avisarNovidade.quantos === 1 ? "pessoa pediu" : "pessoas pediram"} pra ser avisada de novidade
            </p>
            <p className="mt-0.5 text-[12.5px] text-text-secondary">Quer avisar sobre &quot;{avisarNovidade.titulo}&quot;? A Orbi escreve a mensagem.</p>
          </div>
          <Link
            href={`/admin/conversas?lista=querem_novidades&gancho=${encodeURIComponent(`chegou ${avisarNovidade.titulo}`)}`}
            className="shrink-0 rounded-full bg-on-background px-3.5 py-2 text-[12.5px] font-semibold text-white"
          >
            Avisar
          </Link>
          <button type="button" onClick={() => setAvisarNovidade(null)} aria-label="Fechar" className="relative shrink-0 cursor-pointer text-text-tertiary">✕</button>
        </div>
      )}

      {proposta && (
        <div className="mt-4 rounded-[24px] orbi-gradient p-[1.5px]">
          <div className="rounded-[23px] bg-surface-white p-5">
            <p className="text-[12px] uppercase tracking-wide text-text-tertiary">A Orbi leu seu site</p>
            <p className="mt-2 font-[family-name:var(--font-manrope)] text-[19px] font-medium">
              {proposta.siteType === "ecommerce"
                ? "Entendi que você tem uma vitrine online"
                : proposta.siteType === "links"
                ? "Entendi que seu site é uma página de apresentação"
                : "Entendi que você é um negócio de serviços"}
            </p>
            {proposta.motivo && <p className="mt-1 text-[13px] text-text-secondary">{proposta.motivo}</p>}
            <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
              {proposta.siteType === "ecommerce"
                ? `Montei ${proposta.imported} cards de categoria que levam direto para as páginas do seu site.`
                : proposta.siteType === "links"
                ? `Montei ${proposta.imported} cards de navegação apontando para o seu site e contatos.`
                : `Montei ${proposta.imported} cards com os serviços que encontrei, usando as fotos do próprio site.`}
              {proposta.semFoto > 0 && ` ${proposta.semFoto} ${proposta.semFoto === 1 ? "card ficou" : "cards ficaram"} sem foto, em cor neutra.`}
            </p>
            {proposta.semFoto > 0 && (
              <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-surface-soft p-3">
                <div
                  className="flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 text-center"
                  style={{ backgroundColor: colorOf("neutro").bg }}
                >
                  <span className="font-[family-name:var(--font-open-sans)] text-[11px] font-bold leading-tight" style={{ color: colorOf("neutro").fg }}>
                    Ex: Item
                  </span>
                </div>
                <p className="text-[12px] leading-relaxed text-text-secondary">
                  É assim que fica: o nome vira o destaque, com fundo colorido no lugar da foto. Dá pra trocar a cor ou
                  adicionar uma foto depois, quando quiser, não precisa ser agora.
                </p>
              </div>
            )}
            <button onClick={() => setProposta(null)} className="mt-4 rounded-full bg-button-primary px-5 py-2.5 text-[13px] font-medium text-white">
              Beleza, revisar os itens
            </button>
          </div>
        </div>
      )}

      {showCoverExample && <CoverExampleModal onClose={() => setShowCoverExample(false)} />}

      {items.length > 0 && (
        <p className="mt-4 text-[13px] text-text-tertiary">
          {publishedCount === 0 ? "Nenhum item ativo ainda" : `${publishedCount} ${publishedCount === 1 ? "item ativo" : "itens ativos"}`}
        </p>
      )}

      {items.length === 0 && (
        <div className="mt-6 rounded-[28px] border border-divider bg-surface-white p-6">
          <p className="text-[15px] font-medium">✦ Comece importando seu catálogo</p>
          <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
            Cole o link do seu site e a Orbi organiza seus produtos ou serviços no Catálogo automaticamente, muito
            mais rápido do que criar item por item.
          </p>
          <button
            onClick={() => setShowImport(true)}
            className="orbi-gradient mt-4 rounded-full px-5 py-2.5 text-[13px] font-medium text-on-background"
          >
            ✦ Importar do site
          </button>
          <p className="mt-4 text-[13px] leading-relaxed text-text-secondary">
            Ainda não sabe por onde começar? Dá uma olhada em alguns estilos prontos primeiro.
          </p>
          <button
            onClick={() => setShowInspire(true)}
            className="mt-2 rounded-full border border-divider bg-surface-white px-5 py-2.5 text-[13px] font-medium"
          >
            ✦ Inspire-se
          </button>
        </div>
      )}

      {showInspire && (
        <InspireModal
          businessId={businessId}
          inspirePhotos={inspirePhotos}
          onClose={() => {
            setShowInspire(false);
            gravarFlag(`vitrine_estilo_${businessId}`);
          }}
        />
      )}

      <div id="vitrine-itens" className="mt-3 flex scroll-mt-24 flex-col gap-8">
        {sections.map((sec, si) => {
          const isDestaques = sec.name === "Destaques";
          const realCount = sections.filter((s) => s.name !== "Destaques").length;
          const catIdx = si - (sections[0]?.name === "Destaques" ? 1 : 0);
          return (
          <div key={sec.name} data-secao={sec.name} className="scroll-mt-24">
            {/* Itens sem categoria: sem título quando não existe nenhuma
                categoria; com categorias, aparecem como "Sem categoria", sem
                renomear nem excluir (não é uma categoria de verdade). */}
            {!(isDestaques && realCount === 0) && (
            <div
              ref={isDestaques ? undefined : arrastoCats.ref(sec.name)}
              {...(isDestaques ? {} : arrastoCats.props(sec.name))}
              className={`mb-3 flex items-center justify-between gap-2 rounded-2xl transition-shadow ${arrastoCats.pegado === sec.name ? "bg-surface-soft px-2 shadow-lg" : ""}`}
            >
              {isDestaques ? (
                <p className="text-[13px] text-text-tertiary">Sem categoria</p>
              ) : (
                <div className="flex min-w-0 items-center gap-2">
                  <h2 className="truncate font-[family-name:var(--font-manrope)] text-[20px] font-medium">{sec.name}</h2>
                  {/* + ao lado do nome: criar item novo já nesta categoria ou escolher entre os itens que já existem. */}
                  <button
                    type="button"
                    onClick={() => aoTocarMais(sec.name)}
                    disabled={creating}
                    aria-label={`Adicionar item em ${sec.name}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-on-background text-[18px] leading-none text-white shadow-sm active:scale-95 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              )}
              {!isDestaques && (
              <div className="flex shrink-0 items-center gap-1.5">
                {!isDestaques && (
                  <>
                    <button
                      onClick={() => moveCategory(sec.name, -1)}
                      disabled={catIdx === 0}
                      aria-label="Subir categoria"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-soft text-[12px] text-text-secondary disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => moveCategory(sec.name, 1)}
                      disabled={catIdx >= realCount - 1}
                      aria-label="Descer categoria"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-soft text-[12px] text-text-secondary disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </>
                )}
                <button onClick={() => renameCategory(sec.name)} aria-label="Renomear categoria" className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-soft text-[12px] text-text-secondary">✎</button>
                <button onClick={() => deleteCategory(sec.name)} aria-label="Excluir categoria" className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-soft text-[12px] text-red-600">×</button>
              </div>
              )}
            </div>
            )}

            {/* items-start: cada card tem a altura dele; sem isso, um card sem
                rodapé esticava até a altura do vizinho e sobrava branco embaixo. */}
            <div className="flex flex-wrap items-start gap-5">
              {sec.items.map((item) => (
                <ItemCard
                  key={item.id}
                  businessName={businessName}
                  item={item}
                  editing={editingId === item.id}
                  onToggleEdit={() => setEditingId(editingId === item.id ? null : item.id)}
                  onTogglePublish={() => togglePublish(item)}
                  emDestaque={itemEmDestaque(item.id)}
                  onDestacar={() => void alternarDestaque(item.id)}
                  patch={patch}
                  save={save}
                  move={move}
                  idx={sec.items.findIndex((i) => i.id === item.id)}
                  total={sec.items.length}
                  businessId={businessId}
                  brandColors={brandColors}
                  paletteTab={paletteTab}
                  setPaletteTab={setPaletteTab}
                  categories={allCategoryNames}
                  onNewCategory={(name) => { if (!allCategoryNamesRef().includes(name)) saveCategories([...categories, name]); }}
                  onImprove={() => improveWithOrbi(item)}
                  improving={improving === item.id}
                  onDelete={() => deleteItem(item)}
                  slug={slug}
                  temCardapio={temCardapio}
                  whatsapp={whatsapp}
                  showIntroTour={editingId === item.id && !introDone}
                  onIntroDone={finishIntro}
                  promptFn={prompt}
                  arrasto={{ ref: arrastoItens.ref(item.id), props: arrastoItens.props(item.id, editingId !== item.id), pegado: arrastoItens.pegado === item.id }}
                />
              ))}
              {sec.items.length === 0 && (
                <button
                  onClick={() => createItem(sec.name === "Destaques" ? null : sec.name)}
                  className="flex min-h-[90px] w-full items-center justify-center rounded-[20px] bg-[#F2F2EE] text-[13px] font-medium text-text-secondary"
                >
                  + Adicionar item nesta categoria
                </button>
              )}
            </div>
          </div>
          );
        })}
      </div>

      {/* Orbi Insight, um lote de 7 ângulos diferentes pra navegar sem repetir. */}
      {/* Ajustes da página de catálogo, recolhidos: raramente mudam. */}
      <div id="vitrine-ajustes" className="mt-10 scroll-mt-24">
        <button
          onClick={() => setAjustesAbertos((v) => !v)}
          className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-divider bg-surface-white px-4 py-3.5 text-left"
        >
          <span>
            <span className="block text-[14px] font-medium">Título, capa e novidades</span>
            <span className="block text-[12px] text-text-tertiary">Ajustes do topo do catálogo, todos opcionais</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-text-tertiary transition-transform ${ajustesAbertos ? "rotate-180" : ""}`} aria-hidden>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        {ajustesAbertos && (
          <div className="flex flex-col">
      {/* Título e subtítulo que aparecem no topo da página de catálogo pro
          visitante. Em branco, usa o padrão: "[Nome], Catálogo" / "Explore
          nossas soluções." */}
      <div id="vitrine-titulo" className="mt-6 rounded-[24px] bg-surface-soft p-6">
        <p className="text-[13px] uppercase tracking-wide text-text-tertiary">Título da página de catálogo</p>
        <HelperText>O que o visitante vê no topo, ao abrir “O que fazemos”. Deixe em branco pra usar o padrão.</HelperText>
        <input
          value={catalogTitle}
          onChange={(e) => setCatalogTitle(e.target.value)}
          onBlur={saveCatalogTexts}
          placeholder={`${businessName}, Catálogo`}
          className="mt-3 w-full rounded-2xl border border-divider bg-surface-white px-4 py-2.5 text-[15px] outline-none focus:border-on-background"
        />
        <input
          value={catalogSubtitle}
          onChange={(e) => setCatalogSubtitle(e.target.value)}
          onBlur={saveCatalogTexts}
          placeholder="Explore nossas soluções."
          className="mt-2 w-full rounded-2xl border border-divider bg-surface-white px-4 py-2.5 text-[15px] outline-none focus:border-on-background"
        />
      </div>
      {/* Capa do Catálogo, opcional, pode ter várias fotos (vira carrossel). Sem foto, some sem deixar espaço vazio nem aviso. */}
      <div id="vitrine-capa" className="mt-6 scroll-mt-24 rounded-[24px] bg-surface-white p-5 shadow-[0_2px_14px_rgba(17,19,24,0.06)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-[family-name:var(--font-manrope)] text-[17px] font-semibold text-on-background">Capa do Catálogo</p>
              <span className="rounded-full bg-surface-soft px-2 py-0.5 text-[11px] font-medium text-text-tertiary">opcional</span>
            </div>
            <p className="mt-1 text-[12.5px] leading-snug text-text-tertiary">
              Fotos grandes no topo, antes dos itens. Com mais de uma, vira carrossel.
            </p>
          </div>
          <button
            onClick={() => setShowCoverExample(true)}
            className="shrink-0 rounded-full bg-surface-soft px-3 py-1.5 text-[12px] font-medium text-text-secondary"
          >
            Ver exemplo
          </button>
        </div>

        <div className="mt-4">
          <GalleryUpload
            value={coverUrls}
            businessId={businessId}
            max={6}
            emptySlots={1}
            lockedRatio="banner"
            emptyLabel={coverUrls.length === 0 ? "Adicionar foto da capa da página · 1920 x 830 px" : "Adicionar"}
            onChange={async (urls) => {
              snapshot();
              setCoverUrls(urls);
              await supabase.from("businesses").update({ vitrine_cover_urls: urls }).eq("id", businessId);
            }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11.5px] text-text-tertiary">
          <span>{coverUrls.length > 1 ? "Deslize pro lado pra ver todas →" : "Equipe, espaço, bastidores ou produtos"}</span>
          <span className="tabular-nums">{coverUrls.length}/6</span>
        </div>
      </div>
      {/* Faixa opcional "Receba novidades" no topo da Vitrine.
          Desligada, a captura continua só no fim do catálogo, discreta. */}
      <div id="vitrine-novidades" className="mt-4 scroll-mt-24 rounded-[24px] bg-surface-white p-5 shadow-[0_2px_14px_rgba(17,19,24,0.06)]">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-[family-name:var(--font-manrope)] text-[17px] font-semibold text-on-background">Botão de novidades</p>
            <p className="mt-1 text-[12.5px] leading-snug text-text-tertiary">
              Um botão no topo do Catálogo pro cliente deixar o WhatsApp e receber novidades.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={leadTop}
            aria-label="Mostrar botão de novidades no topo"
            onClick={toggleLeadTop}
            className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors ${leadTop ? "bg-[#25D366]" : "bg-divider"}`}
          >
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${leadTop ? "left-[22px]" : "left-0.5"}`} />
          </button>
        </div>

        {/* Prévia de como aparece pro cliente. */}
        <div className={`mt-3 flex items-center gap-3 rounded-full border border-divider bg-surface-white py-2 pl-2 pr-4 transition-opacity ${leadTop ? "" : "opacity-40"}`}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.7 21a2 2 0 0 1-3.4 0" />
            </svg>
          </span>
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">Receba novidades</span>
          <span className="shrink-0 text-[12.5px] font-semibold text-on-background">Quero →</span>
        </div>
        <p className="mt-2 text-[11.5px] text-text-tertiary">
          {leadTop
            ? "Ligado: aparece no topo do Catálogo. Quem deixar o número entra em Conversas, na lista \"Pediram pra ser avisados\"."
            : "Desligado: o convite aparece só no fim do Catálogo, de forma discreta."}
        </p>
      </div>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <OrbiInsightCard className="mt-6">
          <div className="flex items-start justify-between gap-3">
            <OrbiInsightHeader />
            {insights && insights.length > 1 && (
              <span className="shrink-0 rounded-full bg-surface-white px-3 py-1 text-[11px] font-medium text-text-tertiary">
                {insightIdx + 1} de {insights.length}
              </span>
            )}
          </div>
          <OrbiInsightMessage>
            {insights?.[insightIdx] ??
              (publishedCount === 0
                ? "Nenhum item está ativo, os visitantes ainda não veem nada no seu catálogo. Publique pelo menos um."
                : `Você tem ${publishedCount} ${publishedCount === 1 ? "item ativo" : "itens ativos"}. Toque abaixo pra Orbi analisar seu catálogo de verdade.`)}
          </OrbiInsightMessage>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {!insights ? (
              <button onClick={generateInsights} disabled={generatingInsight} className={`${orbiInsightCtaClass} !mt-0 disabled:opacity-60`}>
                {generatingInsight ? "Analisando seu catálogo…" : "Gerar insights"} <OrbiSparkleMini />
              </button>
            ) : (
              <>
                <button onClick={nextInsight} className={`${orbiInsightCtaClass} !mt-0`}>
                  Próximo insight <OrbiSparkleMini />
                </button>
                <button
                  onClick={generateInsights}
                  disabled={generatingInsight}
                  className="rounded-full border border-divider bg-surface-white px-4 py-2 text-[13px] text-text-secondary disabled:opacity-60"
                >
                  {generatingInsight ? "Analisando…" : "Gerar lote novo"}
                </button>
              </>
            )}
          </div>
        </OrbiInsightCard>
      )}

      {showEstilo && typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 sm:items-center" onClick={() => setShowEstilo(false)}>
            <div className="w-full max-w-lg rounded-t-[28px] bg-surface-white p-5 pb-8 sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-[family-name:var(--font-manrope)] text-[19px] font-semibold">Estilo do catálogo</p>
                <button onClick={() => setShowEstilo(false)} className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-soft text-[14px]" aria-label="Fechar">✕</button>
              </div>
              {/* Primeiro a inspiração: vitrines prontas por tipo de negócio. */}
              <button
                onClick={() => { setShowEstilo(false); setShowInspire(true); }}
                className="mt-3 flex w-full items-center gap-3.5 overflow-hidden rounded-[22px] bg-on-background p-3 text-left text-white shadow-[0_14px_30px_-16px_rgba(17,19,24,0.7)] active:scale-[0.99]"
              >
                <span className="relative h-16 w-20 shrink-0" aria-hidden>
                  {(() => {
                    const fotos = Object.values(inspirePhotos).flatMap((t) => t.photos.map((p) => p.url)).slice(0, 3);
                    return [0, 1, 2].map((k) => (
                      <span key={k} className="absolute top-1 h-14 w-11 overflow-hidden rounded-xl ring-2 ring-on-background" style={{ left: k * 16, transform: `rotate(${(k - 1) * 8}deg)`, zIndex: k === 1 ? 3 : 1, background: ["linear-gradient(135deg,#C7F284,#6FD8C4)", "linear-gradient(135deg,#FFD9A8,#FF9FB8)", "linear-gradient(135deg,#9EC5FF,#B69CFF)"][k] }}>
                        {fotos[k] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={fotos[k]} alt="" className="h-full w-full object-cover" />
                        )}
                      </span>
                    ));
                  })()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-tight">Inspire-se com vitrines prontas</span>
                  <span className="mt-0.5 block text-[12px] text-white/70">Aplica o estilo num toque</span>
                </span>
                <span aria-hidden className="text-white/80">→</span>
              </button>

              <p className="mt-5 text-[12.5px] font-medium text-text-tertiary">Ou só as cores</p>
              <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {currentBrandColors.length > 0 && (
                  <PaletteChip label="✦ Sua marca" cores={currentBrandColors} loading={applyingPalette === "orbi"} onClick={() => aplicarPaleta("orbi", currentBrandColors)} />
                )}
                {VITRINE_THEMES.map((t) => (
                  <PaletteChip key={t.id} label={t.name} cores={t.colors} loading={applyingPalette === t.id} onClick={() => aplicarPaleta(t.id, t.colors)} />
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {avisoDesfazer && typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-x-0 bottom-28 z-[60] flex justify-center px-4">
            <div className="flex items-center gap-3 rounded-full bg-on-background py-2 pl-4 pr-2 text-[13px] text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
              <span>{avisoDesfazer}</span>
              <button
                onClick={() => { setAvisoDesfazer(null); undo(); }}
                disabled={undoing}
                className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold"
              >
                {undoing ? "Desfazendo…" : "Desfazer"}
              </button>
            </div>
          </div>,
          document.body,
        )}

      {/* Ação destrutiva, longe dos botões do dia a dia: apaga itens,
          categorias e capa de uma vez. */}
      {(items.length > 0 || categories.length > 0 || coverUrls.length > 0) && (
        <div className="mt-10 border-t border-divider pt-5">
          <p className="text-[12.5px] text-text-tertiary">
            Quer recomeçar do zero? Isso apaga todos os itens, categorias e a capa.
          </p>
          <button
            type="button"
            onClick={renovarVitrine}
            className="mt-2 cursor-pointer rounded-full border border-red-200 bg-surface-white px-4 py-2 text-[13px] font-medium text-red-600"
          >
            Renovar catálogo
          </button>
        </div>
      )}
    </div>
  );
}


const COVER_EXAMPLE_COVERS = [
  "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-03.jpg",
  "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-04.jpg",
  "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-07.jpg",
];
// Itens que preenchem a vitrine de exemplo abaixo da capa (esmaecidos).
const COVER_EXAMPLE_ITEMS: { url: string; title: string; size: "destaque" | "medio" | "alto" | "largo" }[] = [
  { url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-01.jpg", title: "Doce de Leite Crocante", size: "destaque" },
  { url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-02.jpg", title: "Avelã", size: "alto" },
  { url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-05.jpg", title: "Pistache", size: "medio" },
  { url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-06.jpg", title: "Gelato Artesanal", size: "medio" },
  { url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-08.jpg", title: "Caramelo Salgado", size: "largo" },
  { url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-09.jpg", title: "Chocolate Chantilly", size: "medio" },
  { url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/sorveteria-10.jpg", title: "Caramelo", size: "medio" },
];

const EX_SPAN: Record<string, string> = {
  destaque: "col-span-2 aspect-[16/9]",
  largo: "col-span-2 aspect-[1920/830]",
  medio: "col-span-1 aspect-square",
  alto: "col-span-1 row-span-2 aspect-[4/5]",
};

function CoverExampleModal({ onClose }: { onClose: () => void }) {
  const [idx, setIdx] = useState(0);

  // Troca de foto da capa sozinho, pra mostrar que vira carrossel.
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % COVER_EXAMPLE_COVERS.length), 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-[380px] overflow-hidden rounded-t-[24px] bg-[#F3F6F2] sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 pt-4">
          <p className="text-[14px] font-medium">É aqui que a capa aparece</p>
          <button onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-white text-[13px]">✕</button>
        </div>

        {/* Vitrine de exemplo, rolável. Capa iluminada em cima; itens esmaecidos. */}
        <div className="mt-3 max-h-[62vh] overflow-y-auto px-4 pb-4">
          {/* CAPA, destacada (anel + sombra), o foco da tela */}
          <div className="relative">
            <div className="absolute -inset-2 rounded-[22px] bg-[#8FC7B5]/40 blur-md" />
            <div className="relative overflow-hidden rounded-[18px] shadow-[0_10px_30px_rgba(0,0,0,0.18)] ring-2 ring-[#8FC7B5]" style={{ aspectRatio: 1920 / 830 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={COVER_EXAMPLE_COVERS[idx]} alt="Capa" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500" />
              <div className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">✦ Capa do Catálogo</div>
              <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
                {COVER_EXAMPLE_COVERS.map((_, i) => (
                  <span key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-4 bg-white" : "w-1.5 bg-white/60"}`} />
                ))}
              </div>
            </div>
          </div>

          {/* Nome do negócio de exemplo */}
          <p className="mt-4 px-1 font-[family-name:var(--font-manrope)] text-[18px] font-semibold text-[#3A4A44] opacity-40">Gelato Bello</p>

          {/* Itens da vitrine, esmaecidos, só pra dar contexto de "tela cheia" */}
          <div className="mt-2 grid grid-cols-2 gap-2 opacity-40 [grid-auto-flow:dense]">
            {COVER_EXAMPLE_ITEMS.map((item, i) => (
              <div key={i} className={`relative overflow-hidden rounded-[14px] bg-surface-white ${EX_SPAN[item.size]}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.title} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent p-2">
                  <p className="text-[10px] font-semibold text-white">{item.title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-divider bg-background-main p-4">
          <p className="text-[12.5px] leading-relaxed text-text-secondary">
            A capa fica no topo, antes dos produtos. Com mais de uma foto, vira um carrossel que desliza sozinho, ótimo
            pra mostrar o espaço, a equipe ou o clima do seu negócio.
          </p>
          <button onClick={onClose} className="mt-3 w-full rounded-full bg-button-primary py-2.5 text-[13px] font-medium text-white">
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}

/** Bolinhas grandes + a sensação que a paleta passa. O ramo do negócio
 * não aparece: o que ajuda a escolher é o clima, não o rótulo. */
function PaletteChip({ label, cores, loading, onClick }: { label: string; cores: { hex: string }[]; loading: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex w-[104px] shrink-0 cursor-pointer flex-col items-center gap-2 rounded-[20px] border border-divider bg-surface-white px-2 py-3 disabled:opacity-50"
    >
      <span className="flex">
        {cores.slice(0, 4).map((c, i) => (
          <span
            key={i}
            className="h-8 w-8 rounded-full border-2 border-surface-white shadow-sm"
            style={{ backgroundColor: c.hex, marginLeft: i === 0 ? 0 : -11 }}
          />
        ))}
      </span>
      <span className="text-center text-[11.5px] font-medium leading-tight text-text-secondary">
        {loading ? "Aplicando…" : label}
      </span>
    </button>
  );
}

function ItemCard({
  item,
  businessName,
  editing,
  onToggleEdit,
  onTogglePublish,
  emDestaque = false,
  onDestacar,
  patch,
  save,
  move,
  idx,
  total,
  businessId,
  brandColors,
  paletteTab,
  setPaletteTab,
  categories,
  onNewCategory,
  onImprove,
  improving,
  onDelete,
  slug,
  temCardapio = false,
  whatsapp,
  showIntroTour = false,
  onIntroDone,
  promptFn,
  arrasto,
}: {
  item: Item;
  businessName: string;
  arrasto?: { ref: (el: HTMLElement | null) => void; props: Record<string, unknown>; pegado: boolean };
  editing: boolean;
  onToggleEdit: () => void;
  onTogglePublish: () => void;
  emDestaque?: boolean;
  onDestacar?: () => void;
  patch: (id: string, fields: Partial<Item>) => void;
  save: (id: string, fields: Partial<Item>) => Promise<void>;
  move: (item: Item, dir: -1 | 1) => void;
  idx: number;
  total: number;
  businessId: string;
  brandColors: BrandColor[];
  paletteTab: string;
  setPaletteTab: (v: string) => void;
  categories: string[];
  onNewCategory: (name: string) => void;
  onImprove: () => void;
  improving: boolean;
  onDelete: () => void;
  slug: string;
  temCardapio?: boolean;
  whatsapp?: string | null;
  showIntroTour?: boolean;
  onIntroDone?: () => void;
  promptFn: (options: { title: string; placeholder?: string }) => Promise<string | null>;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [menuDestaque, setMenuDestaque] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [allColorsFor, setAllColorsFor] = useState<"box" | "footer" | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(!!(item.starts_at || item.ends_at));
  // Cores, posição e agendamento ficam em "Mais opções". O formato do card
  // continua sempre à vista: é o que mais muda a cara do catálogo.
  const [avancado, setAvancado] = useState(false);
  const mostrarAvancado = avancado || !!showIntroTour;
  const cAv = `${mostrarAvancado ? "" : "hidden "}order-[91]`;
  const [lastUrl, setLastUrl] = useState(item.image_url);
  if (item.image_url !== lastUrl) {
    setLastUrl(item.image_url);
    setImgFailed(false);
  }
  const size = sizeOf(item.layout_size);
  const c = colorOf(item.box_color);
  // Cor do rodapé é independente da "Cor do card" (essa é só pro estado sem
  // foto). Sem escolha, o rodapé fica branco puro, como sempre foi.
  const fc = item.footer_color ? colorOf(item.footer_color) : null;
  const hasPhoto = !!item.image_url && !imgFailed;
  // Tinha foto, mas o link quebrou, diferente de "nunca teve foto".
  const broken = !!item.image_url && imgFailed;
  const ratio = COVER_RATIO_BY_SIZE[size];
  const priceLabel = formatPrice(item);
  // "Médio" fica lado a lado (dois por linha) quando fechado, os outros
  // formatos e o modo de edição sempre ocupam a linha inteira.
  const widthClass = !editing && size === "medio" ? "w-[calc(50%-10px)]" : "w-full";

  // Foto quebrada não pode continuar visível pro público, pausa sozinho e
  // avisa o dono, em vez de deixar um box com aparência de erro no ar.
  useEffect(() => {
    if (broken && item.status === "published") {
      save(item.id, { status: "draft" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [broken]);

  return (
    <div
      id={`item-${item.id}`}
      ref={arrasto?.ref}
      {...(arrasto?.props ?? {})}
      className={`flex flex-col transition-transform ${arrasto?.pegado ? "scale-[1.03]" : ""} ${widthClass}`}
      style={(arrasto?.props as { style?: React.CSSProperties } | undefined)?.style}
    >
      {/* Fora do card, discretos: trocar o formato direto e subir/descer. */}
      {!editing && (
        <div className="mb-1 flex items-center justify-end gap-0.5 px-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => { const ordem: BoxSize[] = ["medio", "largo", "destaque", "alto"]; save(item.id, { layout_size: ordem[(ordem.indexOf(size) + 1) % ordem.length] }); }}
            aria-label={`Formato: ${SIZE_LABEL[size]}. Tocar para trocar`}
            title={`Formato: ${SIZE_LABEL[size]}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-on-background/70 active:scale-90"
          >
            <span className={`scale-[0.6] rounded-[4px] ${FORMA[size]}`} style={{ backgroundColor: FORMA_COR[size] }} />
          </button>
          {/* Faixa branca com o nome embaixo da foto, ou o nome por cima da foto. Só faz sentido com foto. */}
          {hasPhoto && (
            <button
              type="button"
              onClick={() => save(item.id, { title_placement: (item.title_placement ?? "faixa") === "sobre" ? "faixa" : "sobre" })}
              aria-label={(item.title_placement ?? "faixa") === "sobre" ? "Colocar faixa branca com o nome" : "Tirar a faixa branca, nome sobre a foto"}
              title={(item.title_placement ?? "faixa") === "sobre" ? "Sem faixa" : "Com faixa branca"}
              className="flex h-8 w-8 items-center justify-center rounded-full active:scale-90"
            >
              <span className="flex h-[22px] w-[18px] flex-col overflow-hidden rounded-[4px] bg-on-background/70 ring-1 ring-on-background/70">
                <span className="flex-1" />
                {(item.title_placement ?? "faixa") !== "sobre" && <span className="h-[7px] bg-white" />}
              </span>
            </button>
          )}
          {total > 1 && (
            <>
              <button type="button" onClick={() => move(item, -1)} disabled={idx <= 0} aria-label="Subir item" className="flex h-8 w-8 items-center justify-center text-[15px] text-on-background/70 disabled:opacity-25">↑</button>
              <button type="button" onClick={() => move(item, 1)} disabled={idx >= total - 1} aria-label="Descer item" className="flex h-8 w-8 items-center justify-center text-[15px] text-on-background/70 disabled:opacity-25">↓</button>
            </>
          )}
        </div>
      )}
      <div
      // Com cor de rodapé escolhida, não usa bg-surface-white: o "vidro" do painel
      // pinta um degradê branco por cima e clareava a cor, deixando a fonte branca ilegível.
      className={`flex-1 overflow-hidden rounded-[24px] ${!editing && hasPhoto && fc && item.title_placement !== "sobre" ? "" : "bg-surface-white"} shadow-[0_2px_14px_rgba(17,19,24,0.06)] ${arrasto?.pegado ? "shadow-2xl" : ""}`}
      style={!editing && hasPhoto && fc && item.title_placement !== "sobre" ? { backgroundColor: fc.bg } : undefined}
    >
      <div
        className="relative"
        style={{ aspectRatio: RATIOS[ratio].value, minHeight: 150 }}
        onClick={!editing ? onToggleEdit : undefined}
        role={!editing ? "button" : undefined}
      >
        {hasPhoto ? (
          <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image_url!}
            alt={item.title}
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
            onLoad={(e) => {
              // Alguns links "carregam" mas devolvem um arquivo vazio/corrompido , 
              // o navegador não dispara onError nesse caso, então checamos o tamanho real.
              const img = e.currentTarget;
              if (img.naturalWidth === 0 || img.naturalHeight === 0) setImgFailed(true);
            }}
          />
          {item.title_placement === "sobre" && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 pt-12">
              <span className="block font-[family-name:var(--font-manrope)] font-semibold leading-[1.05] text-white" style={{ fontSize: titleFontSize(item.title, sizeOf(item.layout_size)) }}>
                {item.title}
              </span>
              {item.description?.trim() && (
                <span className="mt-1.5 line-clamp-1 text-[13px] leading-snug text-white/85">{resumoCard(item.description)}</span>
              )}
              {priceLabel && <span className="mt-1.5 block text-[14px] font-medium text-white/90">{priceLabel}</span>}
            </div>
          )}
          </>
        ) : editing ? (
          // Sem foto, editando: ícone de foto no meio leva direto ao campo da foto de capa.
          <div className="flex h-full w-full items-center justify-center" style={{ backgroundColor: broken ? "#FBEAEA" : item.box_color && item.box_color !== "neutro" ? c.bg : "#F2F2EE" }}>
            <button
              type="button"
              onClick={() => document.querySelector(`#item-${item.id} [data-guia="foto-item"]`)?.scrollIntoView({ behavior: "smooth", block: "center" })}
              className="flex flex-col items-center gap-2 rounded-[22px] bg-white/85 px-6 py-4 text-on-background shadow-[0_8px_20px_-10px_rgba(17,19,24,0.35)] active:scale-[0.97]"
            >
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="3" y="5" width="18" height="15" rx="3" />
                <circle cx="9" cy="10.5" r="1.8" />
                <path d="M21 16l-5-5-8 8" />
              </svg>
              <span className="text-[13px] font-semibold">Adicionar foto</span>
            </button>
          </div>
        ) : broken ? (
          // Link da foto quebrou, item já foi pausado sozinho (useEffect acima).
          // Clique é tratado pelo container pai, então isso é só uma div visual.
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-2 px-12 text-center"
            style={{ backgroundColor: "#FBEAEA" }}
          >
            <span className="text-[20px]">⚠</span>
            <span className="font-[family-name:var(--font-open-sans)] text-[15px] font-bold leading-snug text-red-700">
              Foto não carregou
            </span>
            <span className="text-[12px] leading-snug text-red-700/80">
              Pausado até você trocar a foto, o público não vê mais este item.
            </span>
          </div>
        ) : (
          // Sem foto: o mesmo cartão da página inicial, só o rodapé (nome, descrição e preço). Neutro é branco;
          // outra cor escolhida pinta o cartão. O card inteiro (tratado pelo container pai) continua clicável pra editar.
          <div
            className="flex h-full w-full flex-col justify-end gap-1 pb-4 pl-4 pr-20 pt-16 text-left"
            style={item.box_color && item.box_color !== "neutro" ? { backgroundColor: c.bg, backgroundImage: c.degrade, color: c.fg } : undefined}
          >
            <span className="line-clamp-2 font-[family-name:var(--font-manrope)] text-[17px] font-medium leading-tight">
              {item.title}
            </span>
            {item.description?.trim() && (
              <span className={`line-clamp-2 text-[13px] leading-snug ${item.box_color && item.box_color !== "neutro" ? "opacity-75" : "text-text-secondary"}`}>{resumoCard(item.description)}</span>
            )}
            {priceLabel && (
              <span className={`mt-0.5 font-[family-name:var(--font-manrope)] text-[14px] font-medium ${item.box_color && item.box_color !== "neutro" ? "opacity-85" : "text-text-secondary"}`}>
                {priceLabel}
              </span>
            )}
          </div>
        )}

        {/* X pequeno pra excluir direto, sem precisar abrir a edição. */}
        <ExcluirComConfirmacao onConfirmar={onDelete} variante="x" />

        {/* Tag preta de editar: deixa explícito que o box é editável, sem
            depender do usuário descobrir que o card inteiro é clicável. */}
        {(hasPhoto || !broken) && !editing && (
          <button
            onClick={(e) => { e.stopPropagation(); onToggleEdit(); }}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-on-background/85 px-2.5 py-1 text-[11px] font-medium text-white shadow backdrop-blur"
            aria-label="Editar item"
          >
            ✎ Editar
          </button>
        )}
        {/* Item aberto com foto: atalho que desce até o painel da foto. */}
        {hasPhoto && editing && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); document.querySelector(`#item-${item.id} [data-guia="foto-item"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
            className="absolute bottom-3 left-1/2 z-10 inline-flex min-h-[44px] -translate-x-1/2 items-center gap-1.5 rounded-full bg-white px-5 text-[14px] font-semibold text-on-background shadow-[0_6px_18px_-6px_rgba(17,19,24,0.45)] active:scale-[0.97]"
          >
            <span aria-hidden>✎</span> Editar imagem
          </button>
        )}

        {/* Selos no canto, só o que precisa da foto pra fazer sentido fica aqui.
            O status (Ativo/Rascunho) agora mora no rodapé branco, junto do título,
            exceto quando não tem rodapé (sem foto ou foto quebrada). */}
        <div className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
          {(!hasPhoto || (item.title_placement === "sobre" && !editing)) && (
            <button
              onClick={(e) => { e.stopPropagation(); onTogglePublish(); }}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-white/95 px-3 py-1.5 text-[11px] font-medium shadow backdrop-blur"
            >
              <span className={`h-1.5 w-1.5 rounded-full ${item.status === "published" ? "bg-orbi-gradient-start" : "bg-text-tertiary"}`} />
              {item.status === "published" ? "Ativo" : "Rascunho"}
            </button>
          )}
          {item.status === "published" && onDestacar && (
            <div className="relative">
              <button
                data-tour="t-catalogo"
                onClick={(e) => { e.stopPropagation(); setMenuDestaque((v) => !v); }}
                aria-label={emDestaque ? "Em destaque na página inicial" : "Destacar na página inicial"}
                aria-expanded={menuDestaque}
                title={emDestaque ? "Em destaque na página inicial" : "Destacar na página inicial"}
                className="selo-vibra flex h-9 w-9 items-center justify-center active:scale-90"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill={emDestaque ? "#F5B400" : "#FFFFFF"} stroke={emDestaque ? "#8A5A00" : "#111318"} strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                  <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z" />
                </svg>
              </button>
              {menuDestaque && createPortal(
                <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/35 px-6" onClick={(e) => { e.stopPropagation(); setMenuDestaque(false); }} role="dialog" aria-modal="true" aria-label="Destaque na página inicial">
                  <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[300px] rounded-3xl bg-white p-5 text-on-background shadow-[0_12px_40px_rgba(17,19,24,0.3)]">
                    <p className="text-[16px] font-medium">{emDestaque ? "Em destaque na página inicial" : "Destacar na página inicial?"}</p>
                    <p className="mt-1 text-[13.5px] leading-snug text-text-secondary">{emDestaque ? "Este item aparece na página inicial. Quer tirar?" : "O item aparece no topo da página inicial."}</p>
                    <div className="mt-4 flex gap-2">
                      <button onClick={() => { onDestacar(); setMenuDestaque(false); }} className="min-h-[44px] flex-1 rounded-full bg-on-background px-4 text-[14px] font-medium text-white">{emDestaque ? "Tirar da página inicial" : "Destacar"}</button>
                      <button onClick={() => setMenuDestaque(false)} className="min-h-[44px] rounded-full bg-[#EFEDE8] px-4 text-[14px] font-medium">Fechar</button>
                    </div>
                  </div>
                </div>,
                document.body,
              )}
            </div>
          )}
          {item.image_is_placeholder && !broken && (
            <span className="rounded-full bg-on-background/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
              ✦ imagem sugerida
            </span>
          )}
          {item.ends_at && new Date(item.ends_at) < new Date() ? (
            <span className="rounded-full bg-red-600/90 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">expirado</span>
          ) : item.starts_at && new Date(item.starts_at) > new Date() ? (
            <span className="rounded-full bg-on-background/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">agendado</span>
          ) : null}
        </div>

      </div>

      {/* "Sem rodapé" (nome sobre a foto): fechado, o card é só a foto, igual
          na página pública. O status vai pro canto da foto. */}
      {(editing || (hasPhoto && item.title_placement !== "sobre")) && (
        <div className={editing ? "border-t border-black/[0.06] bg-[#EFEFEA] p-4" : "p-5"}>
          {!editing ? (
            hasPhoto && item.title_placement === "sobre" ? (
              // Nome já aparece sobre a foto, aqui embaixo fica só o status,
              // sem repetir título/descrição/preço.
              <button onClick={onToggleEdit} className="flex w-full items-center justify-between gap-3 text-left">
                <span
                  onClick={(e) => { e.stopPropagation(); onTogglePublish(); }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-soft px-2.5 py-1 text-[11px] font-medium text-text-secondary"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${item.status === "published" ? "bg-orbi-gradient-start" : "bg-text-tertiary"}`} />
                  {item.status === "published" ? "Ativo" : "Rascunho"}
                </span>
                <span className="text-[12px] text-text-tertiary">Toque para editar</span>
              </button>
            ) : (
            <button onClick={onToggleEdit} className="flex w-full items-center justify-between gap-3 text-left">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate font-[family-name:var(--font-manrope)] text-[19px] font-medium" style={{ color: fc ? fc.fg : "#111318" }}>{item.title}</p>
                  {hasPhoto && (
                    <span
                      onClick={(e) => { e.stopPropagation(); onTogglePublish(); }}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${fc ? "bg-surface-white/70" : "bg-surface-soft text-text-secondary"}`}
                      style={fc ? { color: fc.fg } : undefined}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${item.status === "published" ? "bg-orbi-gradient-start" : fc ? "" : "bg-text-tertiary"}`} style={item.status !== "published" && fc ? { backgroundColor: fc.fg, opacity: 0.5 } : undefined} />
                      {item.status === "published" ? "Ativo" : "Rascunho"}
                    </span>
                  )}
                </div>
                {item.description?.trim() && (
                  <p className="mt-1 line-clamp-1 text-[12px] leading-snug" style={{ color: fc ? fc.fg : "#111318", opacity: 0.7 }}>{resumoCard(item.description)}</p>
                )}
              </div>
              {priceLabel && (
                <p className="shrink-0 font-[family-name:var(--font-manrope)] text-[15px] font-medium" style={{ color: fc ? fc.fg : "#111318" }}>{priceLabel}</p>
              )}
            </button>
            )
          ) : (
          <div className="flex flex-col gap-4">
            <MiniTour
              active={showIntroTour}
              onDone={() => onIntroDone?.()}
              steps={[
                { id: "item-formato", title: "Formato do card", body: "Escolha como esse item aparece na grade do Catálogo: grande, largo, pequeno ou alto. Dá pra mudar quando quiser." },
                { id: "item-capa", title: "Foto do card", body: "É a imagem que aparece no card, dentro do Catálogo. Segue o formato escolhido acima." },
                { id: "item-destino", title: "Página própria do produto", body: "Ative \"Abrir uma página exclusiva\" pra esse item ganhar sua própria página, com carrossel de fotos, descrição e preço, ótimo pra apresentar bem antes da venda." },
              ]}
            />
            <div className="flex items-start justify-between gap-3">
              <input
                data-guia="nome-item"
                value={item.title}
                onChange={(e) => patch(item.id, { title: e.target.value })}
                onBlur={(e) => save(item.id, { title: e.target.value })}
                placeholder="Nome do item"
                className="min-w-0 flex-1 border-b border-divider bg-transparent pb-1 font-[family-name:var(--font-manrope)] text-[19px] font-medium outline-none focus:border-on-background"
              />
              <button onClick={onToggleEdit} className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#1F9E4C] py-1.5 pl-2 pr-3.5 text-[13px] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(31,158,76,0.7)] active:scale-[0.97]"><span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25 text-[11px]">✓</span>Fechar</button>
            </div>

            <div className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]">
              <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Descrição</p>
              <textarea
                value={item.description ?? ""}
                onChange={(e) => patch(item.id, { description: e.target.value })}
                onBlur={(e) => save(item.id, { description: e.target.value || null })}
                rows={3}
                placeholder="Conte o que é, pra quem serve, o que inclui"
                className="mt-2 w-full resize-none rounded-2xl border border-divider px-4 py-2.5 text-[14px] outline-none focus:border-on-background"
              />
              <button data-guia="texto-orbi" onClick={onImprove} disabled={improving} className={`mt-2 rounded-full px-4 py-2 text-[12px] font-medium ${improving ? "bg-surface-soft text-text-secondary" : "orbi-gradient text-on-background disabled:opacity-50"}`}>
                {improving ? <OrbiWorking label="Pensando…" variant="inline" /> : (item.description?.trim() ? "✦ Melhorar texto" : "✦ Gerar texto com IA")}
              </button>
            </div>

            <div className={`${cAv} flex items-center gap-2`}>
              <span className="text-[12px] uppercase tracking-wide text-text-tertiary">Posição</span>
              <button onClick={() => move(item, -1)} disabled={idx <= 0} className="ml-auto h-9 w-9 rounded-full bg-surface-soft text-[15px] disabled:opacity-30" aria-label="Mover para trás">←</button>
              <span className="text-[13px] text-text-secondary">{idx + 1} de {total}</span>
              <button onClick={() => move(item, 1)} disabled={idx === total - 1} className="h-9 w-9 rounded-full bg-surface-soft text-[15px] disabled:opacity-30" aria-label="Mover para frente">→</button>
            </div>

            <div data-tour="item-formato" data-guia="formato-item" className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]">
              <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Formato</p>
              <p className="mt-0.5 text-[12px] leading-snug text-text-tertiary">Vale também na página inicial, quando o formato dos itens lá estiver em “Igual ao Catálogo”.</p>
              <div className="mt-2 flex gap-2">
                {(Object.keys(SIZE_LABEL) as BoxSize[]).map((s) => {
                  const ativo = size === s;
                  return (
                    <button key={s} onClick={() => save(item.id, { layout_size: s })} className={`flex flex-1 flex-col items-center gap-1.5 rounded-2xl border p-2.5 ${ativo ? "border-on-background bg-surface-soft" : "border-divider"}`}>
                      <span className={`rounded-[4px] ${FORMA[s]} ${ativo ? "" : "opacity-45"}`} style={{ backgroundColor: FORMA_COR[s] }} />
                      <span className="text-[11px] text-text-secondary">{SIZE_LABEL[s]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div data-tour="item-capa" data-guia="foto-item" className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]">
              <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Foto de capa</p>
              <div className="mt-2">
                <ImageUpload
                  value={item.image_url}
                  businessId={businessId}
                  lockedRatio={COVER_RATIO_BY_SIZE[size]}
                  lockedReason="Segue o formato do card escolhido acima, pra mudar, troque o formato."
                  promptSubject={item.title}
                  onChange={(url) => save(item.id, { image_url: url, image_is_placeholder: false, box_style: url ? "foto" : "cor" })}
                />
              </div>
            </div>

            {(item.link_kind ?? "produto") === "produto" && (
              <div className="order-[5] overflow-hidden rounded-[22px] border border-divider bg-surface-white">
                {/* Cabeçalho escuro: deixa claro que tudo daqui pra baixo é da
                    página própria do produto, não do card da Vitrine. */}
                <div className="flex items-center gap-3 bg-on-background px-5 py-4 text-white">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <rect x="5" y="3" width="14" height="18" rx="2.5" />
                      <path d="M9 8h6M9 12h6M9 16h3" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold leading-tight">Página própria do produto</p>
                    <p className="mt-0.5 text-[12px] leading-snug text-white/65">Aparece quando o cliente toca no card</p>
                  </div>
                  <Link
                    href={`/${slug}/p/${item.id}`}
                    target="_blank"
                    className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-on-background"
                  >
                    Ver ↗
                  </Link>
                </div>

                <div className="p-5">
                  {(() => {
                    const fotos = item.gallery_urls.filter((u) => !isVideoUrl(u)).length;
                    const videos = item.gallery_urls.length - fotos;
                    const difs = (item.highlights ?? []).filter((h) => h.trim()).length;
                    const resumo = [
                      fotos ? `${fotos} ${fotos === 1 ? "foto" : "fotos"}` : null,
                      videos ? `${videos} ${videos === 1 ? "vídeo" : "vídeos"}` : null,
                      difs ? `${difs} ${difs === 1 ? "diferencial" : "diferenciais"}` : null,
                      item.orbi_hook?.trim() ? "pergunta pra Orbi" : null,
                    ].filter(Boolean);
                    return (
                      <>
                        <p className="text-[13px] leading-snug text-text-secondary">
                          {resumo.length ? `Tem ${resumo.join(", ")}.` : "Ainda sem fotos, diferenciais nem pergunta pra Orbi."}
                        </p>
                        <Link
                          href={`/admin/vitrine/pagina/${item.id}`}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-on-background py-3 text-[14px] font-medium text-white"
                        >
                          Editar a página
                          <span aria-hidden>→</span>
                        </Link>
                        <p className="mt-2 text-center text-[11.5px] text-text-tertiary">Abre a página e você edita tocando nela: fotos, textos e diferenciais.</p>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

            <div className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Cor do card</p>
                <span className="rounded-full bg-[#FFF1C7] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#7A5200]">Só se não usar foto</span>
              </div>
              <p className="mt-1 text-[13px] leading-snug text-text-secondary">
                {item.image_url
                  ? "Este item tem foto, então esta cor não aparece. Ela só vale se você remover a foto."
                  : "Como o card fica sem foto."}
              </p>
              {/* Exemplo: o card sem foto como aparece no catálogo. */}
              <div className="mt-3 flex justify-center p-1">
                <div
                  className="flex aspect-square w-[150px] flex-col justify-end gap-0.5 rounded-[20px] p-3.5 text-left shadow-[0_6px_16px_-8px_rgba(17,19,24,0.3)] transition-colors"
                  style={item.box_color && item.box_color !== "neutro" ? { backgroundColor: c.bg, backgroundImage: c.degrade, color: c.fg } : { backgroundColor: "#FFFFFF", boxShadow: "inset 0 0 0 1px rgba(17,19,24,0.08)" }}
                >
                  <span className="line-clamp-2 font-[family-name:var(--font-manrope)] text-[15px] font-medium leading-tight">{item.title || "Nome do item"}</span>
                  {priceLabel && <span className="text-[12.5px] font-medium opacity-80">{priceLabel}</span>}
                </div>
              </div>
              <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {brandColors.length > 0 && (
                  <button onClick={() => setPaletteTab("Marca")} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium ${paletteTab === "Marca" ? "bg-button-primary text-white" : "bg-surface-soft text-text-secondary"}`}>✦ Marca</button>
                )}
                {PALETTE_GROUPS.map((g) => (
                  <button key={g.name} onClick={() => setPaletteTab(g.name)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium ${paletteTab === g.name ? "bg-button-primary text-white" : "bg-surface-soft text-text-secondary"}`}>{g.name}</button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {paletteTab === "Marca"
                  ? brandColors.map((bc, i) => (
                      <button key={`${bc.hex}-${i}`} onClick={() => save(item.id, { box_color: bc.hex })} aria-label={bc.role ?? bc.hex} title={bc.role ?? bc.hex} className={`h-10 w-10 rounded-full border ${item.box_color.toLowerCase() === bc.hex.toLowerCase() ? "border-2 border-on-background" : "border-black/25"}`} style={{ backgroundColor: bc.hex }} />
                    ))
                  : Object.entries(PALETTE_GROUPS.find((g) => g.name === paletteTab)?.colors ?? {}).map(([key, cc]) => (
                      <button key={key} onClick={() => save(item.id, { box_color: key })} aria-label={cc.label} title={cc.label} className={`h-10 w-10 rounded-full border ${item.box_color === key ? "border-2 border-on-background" : "border-black/25"}`} style={{ backgroundColor: cc.bg, backgroundImage: cc.degrade }} />
                    ))}
                <MoreColorsButton onClick={() => setAllColorsFor("box")} />
              </div>
            </div>

            {/* Com foto, primeiro decide onde vai o nome. Só existe rodapé no
                modo "faixa", então a cor dele só aparece nesse caso, usando a
                mesma paleta já escolhida em "Cor do card" (sem abas repetidas). */}
            {item.image_url && (
              <div className={`${cAv} rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]`}>
                <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Nome do card</p>
                <div className="mt-2 flex gap-2">
                  {(["faixa", "sobre"] as const).map((v) => {
                    const ativo = (item.title_placement ?? "faixa") === v;
                    return (
                      <button
                        key={v}
                        onClick={() => save(item.id, { title_placement: v })}
                        className={`flex flex-1 flex-col gap-2 rounded-2xl border-2 p-2 ${ativo ? "border-on-background" : "border-divider"}`}
                      >
                        <TitlePlacementExample kind={v} footer={fc} photo={hasPhoto ? item.image_url : null} title={item.title} price={priceLabel} ratio={RATIOS[COVER_RATIO_BY_SIZE[size]].value} />
                        <span className={`mt-auto text-[12.5px] font-medium ${ativo ? "" : "text-text-secondary"}`}>
                          {v === "faixa" ? "Com rodapé" : "Sem rodapé"}
                        </span>
                      </button>
                    );
                  })}
                </div>

              </div>
            )}

            {/* Cor da faixa de baixo do card: fica à vista (não escondida em
                "Mais opções") e mostra na hora como o rodapé fica. */}
            {item.image_url && (item.title_placement ?? "faixa") === "faixa" && (
              <div className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]">
                <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Cor da faixa do card</p>
                {/* Exemplo: o card com foto e a faixa na cor escolhida. */}
                <div className="mt-2 flex justify-center p-1">
                  <div className="w-[150px] overflow-hidden rounded-[20px] shadow-[0_6px_16px_-8px_rgba(17,19,24,0.3)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image_url} alt="" className="aspect-square w-full object-cover" />
                    <div className="px-3 py-2.5" style={{ backgroundColor: fc?.bg ?? "#FFFFFF", color: fc?.fg ?? "#111318" }}>
                      <span className="block truncate font-[family-name:var(--font-manrope)] text-[14px] font-medium leading-tight">{item.title || "Nome do item"}</span>
                      {priceLabel && <span className="block text-[12px] opacity-80">{priceLabel}</span>}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    onClick={() => save(item.id, { footer_color: null })}
                    aria-label="Branco"
                    title="Branco"
                    className={`h-10 w-10 rounded-full border bg-white ${!item.footer_color ? "border-2 border-on-background" : "border-black/25"}`}
                  />
                  {(brandColors.length > 0
                    ? brandColors.map((bc, i) => (
                        <button key={`${bc.hex}-${i}`} onClick={() => save(item.id, { footer_color: bc.hex })} aria-label={bc.role ?? bc.hex} title={bc.role ?? bc.hex} className={`h-10 w-10 rounded-full border ${item.footer_color?.toLowerCase() === bc.hex.toLowerCase() ? "border-2 border-on-background" : "border-black/25"}`} style={{ backgroundColor: bc.hex }} />
                      ))
                    : Object.entries(PALETTE_GROUPS[0]?.colors ?? {}).map(([key, cc]) => (
                        <button key={key} onClick={() => save(item.id, { footer_color: key })} aria-label={cc.label} title={cc.label} className={`h-10 w-10 rounded-full border ${item.footer_color === key ? "border-2 border-on-background" : "border-black/25"}`} style={{ backgroundColor: cc.bg }} />
                      )))}
                  <MoreColorsButton onClick={() => setAllColorsFor("footer")} />
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-divider bg-surface-white p-4">
              <p className="text-[13px] uppercase tracking-wide text-text-tertiary">Preço</p>
              <HelperText>Escolha como o valor aparece no card e na página do item.</HelperText>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(Object.keys(PRICE_TYPE_LABEL) as PriceType[]).map((t) => {
                  const ativo = (item.price_type ?? "exato") === t;
                  return (
                    <button
                      key={t}
                      onClick={() => save(item.id, { price_type: t })}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-2 px-3 py-2 text-[13.5px] font-medium transition-colors ${ativo ? "border-on-background bg-surface-white text-on-background" : "border-transparent bg-surface-soft text-text-secondary"}`}
                    >
                      {ativo && <span aria-hidden>✓</span>}
                      {PRICE_TYPE_LABEL[t]}
                    </button>
                  );
                })}
              </div>
              {item.price_type === "sem" ? (
                <p className="mt-2 text-[12px] text-text-tertiary">
                  O card não mostra preço nenhum. Bom pra serviço, portfólio ou quando preço não faz sentido.
                </p>
              ) : item.price_type === "consulta" ? (
                <p className="mt-2 text-[12px] text-text-tertiary">
                  Sem valor, o card mostra só &quot;Sob consulta&quot;. Ideal quando o preço depende do projeto ou é combinado no contato.
                </p>
              ) : (
                <div className="mt-3 flex gap-2 border-t border-divider pt-3">
                  <PrecoCampo
                    valor={item.price}
                    onSalvar={(v) => save(item.id, { price: v })}
                    placeholder={item.price_type === "faixa" ? "De" : "Sem preço"}
                  />
                  {item.price_type === "faixa" && (
                    <PrecoCampo valor={item.price_max} onSalvar={(v) => save(item.id, { price_max: v })} placeholder="Até" />
                  )}
                </div>
              )}
            </div>

            {((item as unknown as { type?: string }).type === "service" || !item.image_url) && (
              <div className="rounded-2xl border border-divider bg-surface-white p-4">
                <p className="text-[13px] uppercase tracking-wide text-text-tertiary">Duração</p>
                <HelperText>Aparece junto do preço no card. Bom para serviços, aulas e atendimentos.</HelperText>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["30 min", "45 min", "1 h", "1h30", "2 h"].map((d) => {
                    const ativo = item.duracao === d;
                    return (
                      <button key={d} type="button" onClick={() => save(item.id, { duracao: ativo ? null : d })} className={`min-h-[40px] rounded-full border-2 px-4 text-[13.5px] font-medium transition-colors ${ativo ? "border-on-background bg-surface-white text-on-background" : "border-transparent bg-surface-soft text-text-secondary"}`}>
                        {ativo && <span aria-hidden>✓ </span>}{d}
                      </button>
                    );
                  })}
                </div>
                <input
                  defaultValue={item.duracao ?? ""}
                  key={item.duracao ?? "vazio"}
                  maxLength={20}
                  placeholder="Outra duração, ex.: 3 aulas"
                  onBlur={(e) => { const v = e.target.value.trim(); if (v !== (item.duracao ?? "")) save(item.id, { duracao: v || null }); }}
                  className="mt-3 w-full rounded-full bg-surface-soft px-4 py-3 text-[14px] outline-none"
                />
              </div>
            )}

            <div className={item.starts_at || item.ends_at ? "order-[91]" : cAv}>
              {/* Agendamento recolhido num botão claro; já abre sozinho se o
                  item tem data marcada, pra não esconder algo ativo. */}
              <button
                type="button"
                onClick={() => setScheduleOpen((v) => !v)}
                className={`flex w-full items-center gap-3 rounded-2xl border bg-surface-white px-3.5 py-3 text-left transition-colors ${scheduleOpen ? "border-on-background" : "border-divider"}`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.starts_at || item.ends_at ? "bg-on-background text-white" : "bg-surface-soft text-on-background"}`}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
                    <path d="M3.5 10h17M8 3v4M16 3v4" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-[14px] font-medium text-on-background">Agendar exibição desse item</span>
                    {(item.starts_at || item.ends_at) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-soft px-2 py-0.5 text-[10.5px] font-medium text-text-secondary">
                        <span className="h-1.5 w-1.5 rounded-full bg-orbi-gradient-start" />
                        Ativo
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-text-tertiary">
                    {item.starts_at || item.ends_at
                      ? [
                          item.starts_at && `De ${new Date(item.starts_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}`,
                          item.ends_at && `até ${new Date(item.ends_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}`,
                        ].filter(Boolean).join(" ")
                      : "Entra e sai do Catálogo sozinho"}
                  </span>
                </span>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-soft text-text-secondary transition-transform ${scheduleOpen ? "rotate-180" : ""}`}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </span>
              </button>
              {scheduleOpen && (
              <>
              <HelperText>Publica e some do Catálogo sozinho nas datas escolhidas, bom pra promoção por tempo limitado.</HelperText>
              <div className="mt-3 flex flex-col gap-2.5">
                <div>
                  <p className="text-[12px] font-medium text-text-tertiary">Começa em</p>
                  <input
                    type="datetime-local"
                    defaultValue={isoToDatetimeLocal(item.starts_at)}
                    onBlur={(e) => save(item.id, { starts_at: datetimeLocalToIso(e.target.value) })}
                    className="mt-1.5 w-full rounded-2xl border border-divider px-4 py-3 text-[14px] outline-none focus:border-on-background"
                  />
                </div>
                <div>
                  <p className="text-[12px] font-medium text-text-tertiary">Termina em</p>
                  <input
                    type="datetime-local"
                    defaultValue={isoToDatetimeLocal(item.ends_at)}
                    onBlur={(e) => save(item.id, { ends_at: datetimeLocalToIso(e.target.value) })}
                    className="mt-1.5 w-full rounded-2xl border border-divider px-4 py-3 text-[14px] outline-none focus:border-on-background"
                  />
                </div>
              </div>
              {(item.starts_at || item.ends_at) && (
                <button onClick={() => save(item.id, { starts_at: null, ends_at: null })} className="mt-2 text-[12px] text-red-600">
                  Remover agendamento
                </button>
              )}
              </>
              )}
            </div>

            <div className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]">
              <p className="text-[13px] uppercase tracking-wide text-text-tertiary">Categoria</p>
              <p className="mt-1 text-[12px] leading-snug text-text-tertiary">Cada categoria vira uma seção com título no Catálogo.</p>
              <div className="mt-3 flex flex-col gap-2">
                {[{ v: null as string | null, t: "Sem categoria" }, ...categories.map((name) => ({ v: name as string | null, t: name }))].map(({ v, t }) => {
                  const ativo = (item.brand_label?.trim() || null) === v;
                  return (
                    <button
                      key={t + (v ?? "")}
                      type="button"
                      onClick={() => save(item.id, { brand_label: v })}
                      aria-pressed={ativo}
                      className={`flex w-full items-center gap-3 rounded-[18px] px-4 py-3 text-left text-[15px] font-normal transition-colors ${ativo ? "bg-on-background text-white" : "bg-[#F2F2EE]"}`}
                    >
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${ativo ? "border-white bg-white" : "border-text-tertiary"}`} aria-hidden>
                        {ativo && <span className="h-2 w-2 rounded-full bg-on-background" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{t}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={async () => {
                    const nome = await promptFn({ title: "Nome da nova categoria", placeholder: "Ex: Bebidas" });
                    if (nome && nome.trim()) {
                      const trimmed = nome.trim();
                      save(item.id, { brand_label: trimmed });
                      onNewCategory(trimmed);
                    }
                  }}
                  className="flex w-full items-center gap-3 rounded-[18px] bg-[#EEF1FB] px-4 py-3 text-left text-[15px] font-semibold text-[#3B5BDB]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center text-[16px] leading-none" aria-hidden>+</span>
                  Nova categoria
                </button>
              </div>
            </div>

            <div data-tour="item-destino" className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.08] shadow-[0_2px_8px_rgba(17,19,24,0.05)]">
              <p className="text-[13px] uppercase tracking-wide text-text-tertiary">Ao tocar no card…</p>
              <div className="mt-3 flex flex-col gap-2">
                {([
                  { v: "produto", titulo: "Abrir a página do produto", dica: "Uma página só desse item, com capa, fotos, descrição e preço.", patch: { link_kind: "produto", target_url: null } },
                  { v: "externo", titulo: "Levar para um link (WhatsApp, site, página de vendas)", dica: "Manda direto para seu site, página de vendas ou WhatsApp.", patch: { link_kind: "externo", target_url: item.target_url ?? "" } },
                  { v: "nenhum", titulo: "Só mostrar", dica: "O card fica de exposição, sem abrir nada.", patch: { link_kind: "nenhum", target_url: null } },
                ] as const).map((o) => {
                  const sel = (item.link_kind ?? "produto") === o.v;
                  return (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => save(item.id, o.patch)}
                      aria-pressed={sel}
                      className={`flex w-full items-start gap-3 rounded-[18px] px-4 py-3.5 text-left transition-colors ${sel ? "bg-on-background text-white" : "bg-[#F2F2EE]"}`}
                    >
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${sel ? "border-white bg-white" : "border-text-tertiary"}`} aria-hidden>
                        {sel && <span className="h-2 w-2 rounded-full bg-on-background" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-normal">{o.titulo}</span>
                        {sel && <span className="mt-0.5 block text-[13px] leading-snug text-white/70">{o.dica}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>

              {item.link_kind === "externo" && (
                <div className="mt-4 flex flex-col gap-2">
                  <input
                    value={item.target_url ?? ""}
                    onChange={(e) => patch(item.id, { target_url: e.target.value })}
                    onBlur={(e) => save(item.id, { target_url: e.target.value || null })}
                    placeholder="Cole o link aqui, https://…"
                    className="w-full rounded-2xl border border-divider px-4 py-2.5 text-[14px] outline-none focus:border-on-background"
                  />
                  {whatsapp && (
                    <button
                      onClick={() => save(item.id, { target_url: whatsappLink(whatsapp, vimPeloOrbibox(businessName, ` e quero saber mais sobre "${item.title}"`)) })}
                      className="self-start rounded-full border border-[#25D366] px-3 py-1.5 text-[13px] font-medium text-on-background"
                    >
                      ☎ Usar o WhatsApp da empresa
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setAvancado((v) => !v)}
              aria-expanded={mostrarAvancado}
              className="order-[90] flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-left text-[14px] font-medium ring-1 ring-black/[0.08]"
            >
              <span>
                Mais opções <span className="font-normal text-text-tertiary">(cores, nome na foto, posição, agendar)</span>
              </span>
              <span className={`text-text-tertiary transition-transform ${mostrarAvancado ? "rotate-180" : ""}`}>⌄</span>
            </button>

            <div className="order-[100] flex flex-col gap-4">
            {item.status === "published" ? (
              <button
                onClick={async () => {
                  await save(item.id, { title: item.title, description: item.description, price: item.price, price_max: item.price_max, brand_label: item.brand_label });
                  setJustSaved(true);
                  setTimeout(() => { setJustSaved(false); onToggleEdit(); }, 700);
                }}
                className={`block w-full rounded-full py-3 text-center text-[14px] font-medium text-white transition-colors ${justSaved ? "bg-orbi-gradient-start" : "bg-button-primary"}`}
              >
                {justSaved ? "✓ Salvo" : "Salvar"}
              </button>
            ) : (
              <>
                {/* Rascunho: o caminho principal é publicar, com um botão claro,
                    em vez de depender da pílula pequena de status no card. */}
                <button
                  onClick={async () => {
                    await save(item.id, { title: item.title, description: item.description, price: item.price, price_max: item.price_max, brand_label: item.brand_label });
                    onTogglePublish();
                  }}
                  className="block w-full rounded-full bg-button-primary py-3 text-center text-[14px] font-medium text-white"
                >
                  Publicar no catálogo
                </button>
                <button
                  onClick={async () => {
                    await save(item.id, { title: item.title, description: item.description, price: item.price, price_max: item.price_max, brand_label: item.brand_label });
                    setJustSaved(true);
                    setTimeout(() => { setJustSaved(false); onToggleEdit(); }, 700);
                  }}
                  className="-mt-1 block w-full rounded-full py-2.5 text-center text-[13px] font-medium text-text-secondary"
                >
                  {justSaved ? "✓ Guardado como rascunho" : "Guardar como rascunho (ninguém vê ainda)"}
                </button>
              </>
            )}

            {(item.link_kind ?? "produto") === "produto" && (
              <Link href={`/${slug}/p/${item.id}`} target="_blank" className="block rounded-full border border-divider py-3 text-center text-[13px] font-medium">
                Ver página do item ↗
              </Link>
            )}
            {temCardapio && <EnviarAoCardapio businessId={businessId} item={item} />}
            <ExcluirComConfirmacao onConfirmar={onDelete} variante="texto" />
            </div>
          </div>
        )}
        </div>
      )}
      {allColorsFor && (
        <AllColorsSheet
          title={allColorsFor === "box" ? "Cor do card" : "Cor do rodapé"}
          current={allColorsFor === "box" ? item.box_color : item.footer_color}
          brandColors={brandColors}
          allowWhite={allColorsFor === "footer"}
          onSelect={(v) => save(item.id, allColorsFor === "box" ? { box_color: v ?? "neutro" } : { footer_color: v })}
          onClose={() => setAllColorsFor(null)}
        />
      )}
      </div>
    </div>
  );
}

// Foto do tema "Escritório de Arquitetura" do Inspire-se, usada só como
// exemplo visual das duas formas de mostrar o nome do card.
const EXEMPLO_FOTO = "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/inspire/arquitetura-01.jpg";

/** Mini card de exemplo: com rodapé (nome numa faixa embaixo da foto) ou
 * sem rodapé (nome sobre a foto, com degradê). */
/** Copia o item para o Cardápio, na categoria dele. Só a foto de capa vai junto. */
function EnviarAoCardapio({ businessId, item }: { businessId: string; item: Item }) {
  const supabase = useRef(createClient()).current;
  const [estado, setEstado] = useState<"parado" | "enviando">("parado");
  const [aviso, setAviso] = useState<string | null>(null);
  const nome = (item.title ?? "").trim();
  if (!nome || nome === "Novo item") return null;
  async function enviar() {
    setEstado("enviando");
    setAviso(null);
    const r = await enviarAoCardapio(supabase, businessId, [{ titulo: nome, descricao: item.description, preco: item.price, foto: item.image_url, categoria: item.brand_label }]);
    setEstado("parado");
    setAviso(avisoDoEnvio(r, "cardápio"));
  }
  return (
    <div>
      <button type="button" onClick={enviar} disabled={estado === "enviando"} className="block w-full rounded-full border border-divider py-3 text-center text-[13px] font-medium disabled:opacity-60">
        {estado === "enviando" ? "Copiando…" : "Copiar para o cardápio"}
      </button>
      <p className="mt-1.5 text-center text-[12px] leading-snug text-text-tertiary">Faz uma cópia no cardápio. Depois, mudar um lado não muda o outro.</p>
      {aviso && <p role="status" className="mt-1.5 text-center text-[12.5px] text-text-secondary">{aviso}</p>}
    </div>
  );
}

function TitlePlacementExample({
  kind,
  footer,
  photo,
  title,
  price,
  ratio,
}: {
  kind: "faixa" | "sobre";
  /** Proporção da foto, a mesma do formato escolhido pro card. */
  ratio: number;
  footer?: { bg: string; fg: string } | null;
  photo?: string | null;
  title?: string;
  price?: string | null;
}) {
  // Espelha o card de verdade: foto, nome e preço dele, e se estiverem
  // vazios fica vazio também. O exemplo do tema Arquitetura só entra
  // inteiro (foto + nome) quando o card ainda não tem foto.
  const src = photo || EXEMPLO_FOTO;
  const nome = photo ? title?.trim() ?? "" : "Sala de Estar";
  const preco = photo ? price ?? null : null;
  // A foto tem o mesmo tamanho nos dois exemplos; o "com rodapé" só ganha a
  // faixa embaixo, que já mostra a cor escolhida.
  return (
    <span className="block w-full overflow-hidden rounded-xl bg-white text-left shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
      <span className="relative block w-full" style={{ aspectRatio: ratio }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        {kind === "sobre" && (nome || preco) && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2.5 pb-2 pt-6">
            {nome && <span className="block truncate text-[11.5px] font-semibold leading-tight text-white">{nome}</span>}
            {preco && <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-white/85">{preco}</span>}
          </span>
        )}
      </span>
      {kind === "faixa" && (
        <span
          className="flex h-[40px] items-center px-2.5 transition-colors"
          style={{ backgroundColor: footer?.bg ?? "#FFFFFF" }}
        >
          <span className="min-w-0">
            {nome && <span className="block truncate text-[11.5px] font-medium leading-tight" style={{ color: footer?.fg ?? "#111318" }}>{nome}</span>}
            {preco && <span className="mt-0.5 block truncate text-[10.5px] leading-tight" style={{ color: footer?.fg ?? "#111318", opacity: 0.8 }}>{preco}</span>}
          </span>
        </span>
      )}
    </span>
  );
}

function MoreColorsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Mais cores"
      title="Mais cores"
      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F2EE] text-[18px] text-text-secondary"
    >
      +
    </button>
  );
}

/** Todas as paletas numa tela só (Marca + todos os grupos) e uma cor livre,
 * pra não depender de trocar de aba pra achar a cor certa. */
function AllColorsSheet({
  title,
  current,
  brandColors,
  allowWhite,
  onSelect,
  onClose,
}: {
  title: string;
  current: string | null;
  brandColors: { hex: string; role?: string | null }[];
  allowWhite?: boolean;
  onSelect: (value: string | null) => void;
  onClose: () => void;
}) {
  const cur = (current ?? "").toLowerCase();
  const pick = (v: string | null) => { onSelect(v); onClose(); };
  const ring = (active: boolean) => (active ? "ring-2 ring-on-background ring-offset-2" : "border border-black/25");
  const customHex = /^#[0-9a-f]{6}$/i.test(current ?? "") ? current! : "#888888";
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50" onClick={onClose}>
      <div className="max-h-[80vh] overflow-y-auto rounded-t-[28px] bg-surface-white p-5" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-divider" aria-label="Fechar" />
        <p className="text-center text-[14px] font-medium">{title}</p>

        {allowWhite && (
          <div className="mt-4">
            <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Padrão</p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              <button onClick={() => pick(null)} aria-label="Branco" title="Branco" className={`h-10 w-10 rounded-full bg-white ${ring(!current)}`} />
            </div>
          </div>
        )}

        {brandColors.length > 0 && (
          <div className="mt-4">
            <p className="text-[12px] uppercase tracking-wide text-text-tertiary">✦ Marca</p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {brandColors.map((bc, i) => (
                <button key={`${bc.hex}-${i}`} onClick={() => pick(bc.hex)} aria-label={bc.role ?? bc.hex} title={bc.role ?? bc.hex} className={`h-10 w-10 rounded-full ${ring(cur === bc.hex.toLowerCase())}`} style={{ backgroundColor: bc.hex }} />
              ))}
            </div>
          </div>
        )}

        {PALETTE_GROUPS.map((g) => (
          <div key={g.name} className="mt-4">
            <p className="text-[12px] uppercase tracking-wide text-text-tertiary">{g.name}</p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {Object.entries(g.colors).map(([key, cc]) => (
                <button key={key} onClick={() => pick(key)} aria-label={cc.label} title={cc.label} className={`h-10 w-10 rounded-full ${ring(cur === key.toLowerCase())}`} style={{ backgroundColor: cc.bg, backgroundImage: cc.degrade }} />
              ))}
            </div>
          </div>
        ))}

        <div className="mt-5 mb-2">
          <p className="text-[12px] uppercase tracking-wide text-text-tertiary">Outra cor</p>
          <label className="mt-2 flex cursor-pointer items-center gap-2.5 self-start">
            <input
              type="color"
              defaultValue={customHex}
              onChange={(e) => onSelect(e.target.value)}
              className="h-10 w-10 cursor-pointer rounded-full border border-divider bg-transparent p-0"
            />
            <span className="text-[13px] text-text-secondary">Escolher qualquer cor</span>
          </label>
        </div>
      </div>
    </div>
  );
}


// Campo de preço que aceita vírgula ("12,50") e "R$". Guarda o texto enquanto a
// pessoa digita e só converte pra número ao sair do campo.
function PrecoCampo({ valor, onSalvar, placeholder }: { valor: number | null | undefined; onSalvar: (v: number | null) => void; placeholder: string }) {
  const [texto, setTexto] = useState(precoParaCampo(valor));
  const [focado, setFocado] = useState(false);
  const [invalido, setInvalido] = useState(false);
  const mostrado = focado ? texto : precoParaCampo(valor);
  return (
    <div className="relative w-full">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[14px] text-text-tertiary">R$</span>
      <input
        value={mostrado}
        onFocus={() => {
          setTexto(precoParaCampo(valor));
          setFocado(true);
        }}
        onChange={(e) => {
          setTexto(e.target.value.replace(/[^\d.,]/g, ""));
          setInvalido(false);
        }}
        onBlur={() => {
          setFocado(false);
          const v = parsePreco(texto);
          if (texto.trim() && v === null) {
            setInvalido(true);
            return;
          }
          if (v !== (valor ?? null)) onSalvar(v);
        }}
        inputMode="decimal"
        placeholder={placeholder}
        aria-invalid={invalido}
        className={`w-full rounded-2xl border py-2.5 pl-10 pr-4 text-[14px] outline-none focus:border-on-background ${invalido ? "border-red-400" : "border-divider"}`}
      />
      {invalido && <p className="mt-1 text-[11px] text-red-500">Use só números, ex: 49,90</p>}
    </div>
  );
}


/**
 * Excluir em dois toques: o primeiro troca o botão por "Confirmar exclusão"
 * (vermelho) e o segundo exclui de verdade. Se a pessoa não confirmar em
 * poucos segundos, volta ao normal.
 */
function ExcluirComConfirmacao({ onConfirmar, variante }: { onConfirmar: () => void; variante: "x" | "texto" }) {
  const [confirmando, setConfirmando] = useState(false);
  useEffect(() => {
    if (!confirmando) return;
    const t = setTimeout(() => setConfirmando(false), 4500);
    return () => clearTimeout(t);
  }, [confirmando]);

  if (variante === "x") {
    return confirmando ? (
      <button
        onClick={(e) => { e.stopPropagation(); onConfirmar(); }}
        className="absolute left-3 top-3 z-10 flex h-9 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-[13px] font-medium text-white shadow-lg active:scale-95"
        aria-label="Confirmar exclusão do item"
      >
        Confirmar exclusão
      </button>
    ) : (
      <button
        onClick={(e) => { e.stopPropagation(); setConfirmando(true); }}
        className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-surface-white/95 text-[13px] text-text-secondary shadow backdrop-blur"
        aria-label="Excluir item"
      >
        ✕
      </button>
    );
  }
  return confirmando ? (
    <button onClick={onConfirmar} className="block min-h-[48px] w-full rounded-full bg-red-600 py-3 text-center text-[14px] font-medium text-white active:scale-[0.99]">
      Confirmar exclusão
    </button>
  ) : (
    <button onClick={() => setConfirmando(true)} className="block min-h-[48px] w-full rounded-full py-3 text-center text-[13px] font-medium text-red-600">
      Excluir item
    </button>
  );
}
