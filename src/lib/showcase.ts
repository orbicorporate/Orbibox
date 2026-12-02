// Vocabulário compartilhado da vitrine, usado no construtor (admin) e na vitrine pública.

export type BoxSize = "destaque" | "largo" | "medio" | "alto";
export type BoxStyle = "cor" | "foto" | "foto_mat";

export const SIZE_LABEL: Record<BoxSize, string> = {
  destaque: "Grande",
  largo: "Largo",
  medio: "Pequeno",
  alto: "Alto",
};

// Classes de grade por formato (grade de 2 colunas).
export const SIZE_CLASS: Record<BoxSize, string> = {
  destaque: "col-span-2 min-h-[190px]",
  largo: "col-span-2 min-h-[110px]",
  medio: "col-span-1 min-h-[150px]",
  alto: "col-span-1 row-span-2 min-h-[240px]",
};

// A foto de capa preenche o box, então ela segue o formato do box, não uma
// escolha própria. Largo e Destaque são baixinhos (paisagem), Alto é bem
// vertical (retrato), Médio fica perto de quadrado. Compartilhado entre o
// editor (admin) e a página pública, pra capa nunca ficar diferente dos dois lados.
export const COVER_RATIO_BY_SIZE: Record<BoxSize, "quadrado" | "retrato" | "paisagem" | "banner"> = {
  destaque: "paisagem",
  largo: "banner",
  medio: "quadrado",
  alto: "retrato",
};

/** Formato das fotos do carrossel na página do produto: quadrado, vertical
 * (4:5) ou paisagem. Sem escolha salva, segue a capa quando ela é paisagem;
 * nos demais casos cai no quadrado. */
export type GalleryRatio = "quadrado" | "retrato" | "paisagem";
export function galleryRatioOf(gallery_ratio: string | null | undefined, layout_size: string | null | undefined): GalleryRatio {
  if (gallery_ratio === "quadrado" || gallery_ratio === "retrato" || gallery_ratio === "paisagem") return gallery_ratio;
  const capa = COVER_RATIO_BY_SIZE[sizeOf(layout_size ?? "")];
  return capa === "paisagem" ? "paisagem" : "quadrado";
}

type Swatch = { bg: string; fg: string; label: string; /** Degradê opcional por cima da cor sólida (que serve de reserva). */ degrade?: string };

// Paletas do editor de box, em grupos. "Padrão" é a original (neutros + Orbi).
// As quatro novas são curadoria fixa; "Marca" (fora daqui, ver colorOf) é
// montada em tempo real com as cores que a Orbi definiu no DNA da marca.
export const PALETTE_GROUPS: { name: string; colors: Record<string, Swatch> }[] = [
  {
    name: "Padrão",
    colors: {
      neutro: { bg: "#F1EFE8", fg: "#2C2C2A", label: "Neutro" },
      claro: { bg: "#FFFFFF", fg: "#111318", label: "Claro" },
      escuro: { bg: "#111318", fg: "#F7F7F4", label: "Escuro" },
      verde: { bg: "#EAF3DE", fg: "#173404", label: "Verde" },
      teal: { bg: "#E1F5EE", fg: "#04342C", label: "Teal" },
      coral: { bg: "#FAECE7", fg: "#4A1B0C", label: "Coral" },
      azul: { bg: "#E6F1FB", fg: "#042C53", label: "Azul" },
    },
  },
  {
    name: "Premium",
    colors: {
      "premium-onix": { bg: "#18140F", fg: "#F0E6CE", label: "Ônix" },
      "premium-champagne": { bg: "#F1E4C3", fg: "#4A3B12", label: "Champagne" },
      "premium-bordo": { bg: "#3B0D14", fg: "#F5D9DE", label: "Bordô" },
      "premium-platina": { bg: "#E7E4DC", fg: "#2B2A26", label: "Platina" },
    },
  },
  {
    name: "Luxury",
    colors: {
      "luxury-esmeralda": { bg: "#0E2B22", fg: "#CFF3E4", label: "Esmeralda" },
      "luxury-marfim": { bg: "#FAF6EE", fg: "#3A3527", label: "Marfim" },
      "luxury-dourado": { bg: "#F4E3B2", fg: "#6B4E05", label: "Dourado" },
      "luxury-grafite": { bg: "#23211D", fg: "#EDEAE2", label: "Grafite" },
    },
  },
  {
    name: "Yung",
    colors: {
      "yung-rosa": { bg: "#FFD6EC", fg: "#7A0E52", label: "Rosa choque" },
      "yung-lima": { bg: "#E8FF9E", fg: "#3B4B00", label: "Lima" },
      "yung-lilas": { bg: "#E7DBFF", fg: "#4B2E8C", label: "Lilás" },
      "yung-ciano": { bg: "#CFFBFF", fg: "#044B52", label: "Ciano" },
    },
  },
  {
    name: "Energy",
    colors: {
      "energy-laranja": { bg: "#FFE1C2", fg: "#7A3300", label: "Laranja" },
      "energy-vermelho": { bg: "#FFD9D6", fg: "#7A140E", label: "Vermelho" },
      "energy-amarelo": { bg: "#FFF3B0", fg: "#6B5200", label: "Amarelo" },
      "energy-magenta": { bg: "#FFD3EE", fg: "#7A0A52", label: "Magenta" },
    },
  },
  {
    // Cores cheias, saturadas, o clássico "primária/secundária" bem forte,
    // com texto claro por cima. Pra quem quer o box gritando cor.
    name: "Primárias",
    colors: {
      "prim-vermelho": { bg: "#E5322B", fg: "#FFFFFF", label: "Vermelho" },
      "prim-azul": { bg: "#1D4ED8", fg: "#FFFFFF", label: "Azul" },
      "prim-amarelo": { bg: "#F5C400", fg: "#3D2E00", label: "Amarelo" },
      "prim-verde": { bg: "#188A3A", fg: "#FFFFFF", label: "Verde" },
      "prim-laranja": { bg: "#EA6A0A", fg: "#FFFFFF", label: "Laranja" },
      "prim-roxo": { bg: "#6D28D9", fg: "#FFFFFF", label: "Roxo" },
    },
  },
  {
    // Degradês de destaque, para uma página ou item que precisa chamar atenção (campanha, Natal).
    name: "Cereja",
    colors: {
      "cereja-degrade": { bg: "#CC1739", fg: "#FFFFFF", label: "Cereja", degrade: "linear-gradient(135deg, #A80F2B 0%, #CC1739 55%, #E4264C 100%)" },
      "marca-vermelho": { bg: "#B11D29", fg: "#FFFFFF", label: "Vermelho da marca", degrade: "linear-gradient(135deg, #7E1019 0%, #B11D29 55%, #D8323F 100%)" },
      "marca-preto": { bg: "#111318", fg: "#FFFFFF", label: "Preto da marca", degrade: "linear-gradient(135deg, #000000 0%, #1A1D23 60%, #2E333B 100%)" },
      "cereja-noite": { bg: "#7F1D36", fg: "#FFE9EE", label: "Cereja escuro", degrade: "linear-gradient(135deg, #3D0A18 0%, #7F1D36 60%, #A80F2B 100%)" },
    },
  },
  {
    // Tons suaves e leitosos, texto escuro, delicado sem ser sem graça.
    name: "Pastel",
    colors: {
      "pastel-rosa": { bg: "#F8C8D4", fg: "#7A2438", label: "Rosa" },
      "pastel-pessego": { bg: "#FBD5B5", fg: "#7A3B12", label: "Pêssego" },
      "pastel-manteiga": { bg: "#FBEFB0", fg: "#6B5600", label: "Manteiga" },
      "pastel-menta": { bg: "#BFEBD1", fg: "#0E4A2C", label: "Menta" },
      "pastel-ceu": { bg: "#BFDCF5", fg: "#0C3A63", label: "Céu" },
      "pastel-lavanda": { bg: "#DCCBF3", fg: "#43277A", label: "Lavanda" },
    },
  },
  {
    // Neon/brilhante, alta vibração. Fundo forte com texto de máximo contraste.
    name: "Brilhante",
    colors: {
      "bril-lima": { bg: "#B7F34A", fg: "#1E3A00", label: "Lima neon" },
      "bril-ciano": { bg: "#12E0D4", fg: "#003733", label: "Ciano" },
      "bril-pink": { bg: "#FF3D9A", fg: "#FFFFFF", label: "Pink" },
      "bril-roxo": { bg: "#8B2BFF", fg: "#FFFFFF", label: "Roxo elétrico" },
      "bril-laranja": { bg: "#FF6A00", fg: "#FFFFFF", label: "Tangerina" },
      "bril-azul": { bg: "#1FA2FF", fg: "#03294D", label: "Azul elétrico" },
    },
  },
];

// Todas as cores das paletas fixas, achatadas, usado pra resolver por chave.
export const BOX_COLORS: Record<string, Swatch> = Object.assign(
  {},
  ...PALETTE_GROUPS.map((g) => g.colors)
);

/** Preto ou branco, o que der mais contraste sobre o hex informado. */
export function contrastFg(hex: string): string {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = lin(parseInt(hex.slice(1, 3), 16));
  const g = lin(parseInt(hex.slice(3, 5), 16));
  const b = lin(parseInt(hex.slice(5, 7), 16));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Escolhe a fonte (escura ou branca) com maior contraste real sobre o fundo.
  const comBranco = 1.05 / (L + 0.05);
  const comEscuro = (L + 0.05) / 0.057;
  return comEscuro >= comBranco ? "#111318" : "#FFFFFF";
}

/**
 * Resolve a cor de um box. Aceita tanto uma chave de paleta fixa ("verde",
 * "premium-onix"...) quanto um hex literal ("#1C1B1C"), é assim que a
 * "Paleta da marca" funciona: ao escolher, salvamos o hex direto, já que
 * essas cores são únicas de cada negócio e não existem como chave fixa.
 */
export function colorOf(key: string | null | undefined): Swatch {
  if (!key) return BOX_COLORS.neutro;
  if (BOX_COLORS[key]) return BOX_COLORS[key];
  if (/^#[0-9a-fA-F]{6}$/.test(key)) {
    return { bg: key, fg: contrastFg(key), label: "Cor da marca" };
  }
  return BOX_COLORS.neutro;
}

export function sizeOf(key: string | null | undefined): BoxSize {
  return (["destaque", "largo", "medio", "alto"] as const).includes(key as BoxSize)
    ? (key as BoxSize)
    : "medio";
}

/**
 * Tamanho de fonte do título num card sem foto, se adapta ao formato do
 * card e ao comprimento do título. Card grande (destaque/largo) comporta
 * fonte maior; título longo puxa pra baixo pra não estourar. Retorna string
 * com "px" pronta pro style inline.
 */
export function titleFontSize(title: string, size: BoxSize): string {
  const len = (title ?? "").trim().length;
  // teto por formato do card
  const base = size === "destaque" ? 22 : size === "largo" ? 19 : size === "alto" ? 18 : 16;
  // encolhe conforme o título fica longo
  let px = base;
  if (len > 14) px -= 2;
  if (len > 22) px -= 3;
  if (len > 34) px -= 3;
  if (len > 48) px -= 3;
  return `${Math.max(12, px)}px`;
}

// Agrupa itens em seções por categoria, preservando a ordem de position.
/**
 * Agrupa os itens da Vitrine em seções, igual no painel e na página:
 * - itens sem categoria vêm primeiro, numa seção sem título (name = "");
 * - depois as categorias, na ordem definida pelo dono (vitrine_categories),
 *   e por fim as que só existem nos itens, na ordem em que aparecem.
 */
export function groupByCategory<T extends { brand_label: string | null; position: number }>(items: T[], ordem: string[] = []) {
  const ordered = [...items].sort((a, b) => a.position - b.position);
  const semCategoria = ordered.filter((i) => !i.brand_label?.trim());
  const nomes = Array.from(new Set([...ordem.map((n) => n.trim()).filter(Boolean), ...ordered.map((i) => i.brand_label?.trim() ?? "").filter(Boolean)]));
  const secoes = nomes
    .map((name) => ({ name, items: ordered.filter((i) => i.brand_label?.trim() === name) }))
    .filter((s) => s.items.length > 0);
  return [...(semCategoria.length ? [{ name: "", items: semCategoria }] : []), ...secoes];
}

export type PriceType = "sem" | "exato" | "a_partir" | "faixa" | "media" | "consulta";

export const PRICE_TYPE_LABEL: Record<PriceType, string> = {
  sem: "Sem preço",
  exato: "Preço exato",
  a_partir: "A partir de",
  faixa: "Faixa de preço",
  media: "Média de",
  consulta: "Sob consulta",
};

function brl(v: number) {
  return `R$ ${v.toFixed(2).replace(".", ",")}`;
}

/** Formata o preço de um item conforme o tipo escolhido, mesma regra usada
 * na Vitrine, na grade pública e na página do item, pra nunca ficar diferente. */
/** Texto do card: só as primeiras palavras, para o box não mostrar a descrição inteira. A página do item mostra tudo. */
export function resumoCard(texto: string | null | undefined, palavras = 4): string {
  const p = (texto ?? "").trim().split(/\s+/).filter(Boolean);
  return p.length <= palavras ? p.join(" ") : `${p.slice(0, palavras).join(" ").replace(/[.,;:!?]+$/, "")}…`;
}

export function formatPrice(item: { price: number | null; price_type?: string | null; price_max?: number | null }): string | null {
  const tipo = (item.price_type as PriceType) || "exato";
  // "Sob consulta" não depende de valor, mostra o rótulo direto.
  if (tipo === "consulta") return "Sob consulta";
  // "Sem preço": o card não mostra nada de preço, mesmo que tenha valor salvo.
  if (tipo === "sem") return null;
  if (item.price == null) return null;
  switch (tipo) {
    case "a_partir":
      return `A partir de ${brl(item.price)}`;
    case "media":
      return `Média de ${brl(item.price)}`;
    case "faixa":
      return item.price_max != null ? `${brl(item.price)} a ${brl(item.price_max)}` : brl(item.price);
    default:
      return brl(item.price);
  }
}

/** Biblioteca de ícones do app. Poucas formas simples (que combinam com qualquer
 * paleta) e muitos emojis coloridos por assunto, todos bem diferentes entre si.
 * Ícones já salvos em boxes antigos seguem funcionando mesmo se não estiverem aqui.
 * "\uFE0E" força a versão em texto (preto e branco) de símbolos que alguns
 * sistemas tentam renderizar como emoji colorido. */
export const ICON_LIBRARY = [
  // Mais usados (aparecem antes de "Ver mais")
  "🍴", "🍽\uFE0F", "☕", "🍕", "🍔", "🍰", "🥂", "🍷",
  "🛍\uFE0F", "👗", "💇", "💅", "🎁", "🎟\uFE0F", "💰", "🏷\uFE0F",
  "📍", "📞", "💬", "📅", "📷", "⭐", "🔥", "🚀",
  // Comida e bebida
  "🍺", "🥗", "🍣", "🥩", "🍦", "🥖", "🍫", "🍹", "🍳", "🌮", "🍇", "🥑",
  // Beleza e saúde
  "✂\uFE0F", "💄", "🧴", "🪞", "💆", "🩺", "💊", "🦷", "🧘", "❤\uFE0F",
  // Esporte e lazer
  "🏋\uFE0F", "⚽", "🚴", "🏊", "🎾", "🎵", "🎮", "🎬", "🎤", "🎨",
  // Casa, obra e serviços
  "🏠", "🔧", "🧰", "🔑", "🛠\uFE0F", "💡", "🧹", "🪴",
  // Veículos e entrega
  "🚗", "🚚", "🛵", "✈\uFE0F", "📦",
  // Moda e compras
  "👕", "👟", "👜", "💍", "💎", "🕶\uFE0F", "🧸", "🎈",
  // Natureza e animais
  "🐶", "🐱", "🌿", "🌸", "☀\uFE0F", "🌊", "🍀", "🦋",
  // Negócio e contato
  "🏆", "🎉", "📣", "📋", "✉\uFE0F", "🕐", "🌐", "📱", "💳", "🤝", "🎓", "📚",
  // Expressões
  "😊", "😍", "🥳", "👍", "🙏", "👋",
  // Formas e símbolos simples
  "◆", "●", "★", "✦", "→", "✓", "⚡\uFE0E", "@", "$", "‼",
];

/** Primeiros ícones mostrados antes de tocar em "Ver mais", os mais comuns. */
export const ICON_LIBRARY_PREVIEW_COUNT = 24;

/** Valores de ícone que são animações em canvas ou CSS (esfera, check, disco
 * de contato, logo, pin, e os selos de emoji). Regra do app: ícone animado
 * sempre roda com FUNDO TRANSPARENTE, herda o fundo do box, sem quadradinho
 * de cor por trás. */
export const ANIMATED_ICONS = [
  "__orb__", "__orbcheck__", "__orbwa__", "__wadisc__", "__google__", "__pin__",
  "__money__", "__percent__", "__arrow__", "__heart__", "__gift__", "__happy__", "__dog__", "__leaf__", "__ticket__",
] as const;

export function isAnimatedIcon(icon: string | null | undefined): boolean {
  return !!icon && (ANIMATED_ICONS as readonly string[]).includes(icon);
}

/** Extrai o ID de um vídeo do YouTube de várias formas de link
 * (youtube.com/watch?v=, youtu.be/, /shorts/, /embed/). Retorna null se
 * não for um link do YouTube. */
export function youtubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?[^ ]*v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  return null;
}

/** Diz se uma entrada da galeria é um vídeo do YouTube (vs. uma imagem). */
export function isYoutube(url: string): boolean {
  return youtubeId(url) !== null;
}

/** Extrai o código de um Reels/post do Instagram (instagram.com/reel/CODE/,
 * /reels/CODE/, /p/CODE/, /tv/CODE/). Retorna null se não for um link do
 * Instagram desses formatos. */
export function instagramReelId(url: string): string | null {
  if (!url) return null;
  const m = url.match(/instagram\.com\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}

/** Diz se uma entrada da galeria é um Reels/post do Instagram. */
export function isInstagramReel(url: string): boolean {
  return instagramReelId(url) !== null;
}

/** Diz se uma entrada da galeria é um vídeo de qualquer tipo suportado
 * (YouTube ou Instagram), útil pra filtrar fotos de vídeos de forma genérica. */
/** Capa do item: a foto de capa; sem ela, a primeira foto (não vídeo) da página do item. */
export function capaDoItem(imageUrl: string | null | undefined, galeria: string[] | null | undefined): string | null {
  if (imageUrl) return imageUrl;
  return (galeria ?? []).find((u) => !!u && !isVideoUrl(u)) ?? null;
}

export function isVideoUrl(url: string): boolean {
  return isYoutube(url) || isInstagramReel(url);
}

/** Curadoria de cores vibrantes pra Orbi (esfera de partículas), sempre
 * saturadas o bastante pra ficarem bonitas na animação, evitando tons
 * apagados demais. A pessoa escolhe duas; qualquer combinação funciona bem
 * porque o degradê interpola suavemente entre elas. */
export const ORBI_SPHERE_COLORS: { hex: string; label: string }[] = [
  { hex: "#7FE84A", label: "Verde-limão" },
  { hex: "#12E0D4", label: "Ciano" },
  { hex: "#1FA2FF", label: "Azul elétrico" },
  { hex: "#1D4ED8", label: "Azul" },
  { hex: "#8B2BFF", label: "Roxo elétrico" },
  { hex: "#6D28D9", label: "Roxo" },
  { hex: "#FF3D9A", label: "Pink" },
  { hex: "#E5322B", label: "Vermelho" },
  { hex: "#FF6A00", label: "Tangerina" },
  { hex: "#F5C400", label: "Amarelo" },
  { hex: "#188A3A", label: "Verde" },
  { hex: "#F0F0EA", label: "Prata" },
  { hex: "#D9EC37", label: "Verde-amarelado" },
  { hex: "#000000", label: "Preto" },
  { hex: "#FFFFFF", label: "Branco" },
  { hex: "#4A4A4A", label: "Grafite" },
  // Tons nobres, mais sóbrios e sofisticados, pra marcas com uma
  // identidade mais elegante em vez de vibrante/lúdica.
  { hex: "#7A1F3D", label: "Vinho" },
  { hex: "#046A38", label: "Esmeralda" },
  { hex: "#14213D", label: "Azul-marinho" },
  { hex: "#B8860B", label: "Dourado" },
  { hex: "#5B2A6E", label: "Ameixa" },
  { hex: "#B5533C", label: "Terracota" },
  { hex: "#6E5A3D", label: "Bronze" },
  { hex: "#2E4034", label: "Verde-caça" },
  // Ampliação da paleta: pastéis, joias e neutros pra mais variedade.
  { hex: "#FF8FA3", label: "Rosa-claro" },
  { hex: "#F4A261", label: "Pêssego" },
  { hex: "#FFD166", label: "Mostarda-claro" },
  { hex: "#B5E48C", label: "Verde-menta" },
  { hex: "#76C893", label: "Verde-água" },
  { hex: "#48CAE4", label: "Azul-céu" },
  { hex: "#A2D2FF", label: "Azul-bebê" },
  { hex: "#CDB4DB", label: "Lavanda" },
  { hex: "#BDB2FF", label: "Lilás" },
  { hex: "#FFC6FF", label: "Rosa-pastel" },
  { hex: "#06D6A0", label: "Turquesa" },
  { hex: "#118AB2", label: "Petróleo" },
  { hex: "#073B4C", label: "Azul-profundo" },
  { hex: "#9B2226", label: "Carmim" },
  { hex: "#BB3E03", label: "Ferrugem" },
  { hex: "#CA6702", label: "Âmbar" },
  { hex: "#606C38", label: "Oliva" },
  { hex: "#283618", label: "Verde-musgo" },
  { hex: "#3D405B", label: "Índigo-fosco" },
  { hex: "#8D99AE", label: "Cinza-azulado" },
  { hex: "#457B9D", label: "Azul-sereno" },
  { hex: "#E07A5F", label: "Coral-terroso" },
  { hex: "#C9ADA7", label: "Rosé-nude" },
  { hex: "#0F4C5C", label: "Verde-abissal" },
  // Duas fileiras extras de tons nobres, pra marcas mais sofisticadas.
  { hex: "#3C1518", label: "Bordô-escuro" },
  { hex: "#69140E", label: "Mogno" },
  { hex: "#8C2F39", label: "Rubi-fosco" },
  { hex: "#A44A3F", label: "Telha" },
  { hex: "#4A5240", label: "Verde-sálvia" },
  { hex: "#36453B", label: "Verde-pinho" },
  { hex: "#1B3A4B", label: "Azul-noite" },
  { hex: "#22223B", label: "Índigo-escuro" },
  { hex: "#4A4E69", label: "Cinza-violeta" },
  { hex: "#9A8C98", label: "Malva" },
  { hex: "#54494B", label: "Carvão-quente" },
  { hex: "#7F5539", label: "Café" },
  { hex: "#9C6644", label: "Caramelo" },
  { hex: "#DDA15E", label: "Ocre-claro" },
  { hex: "#BC6C25", label: "Âmbar-queimado" },
  { hex: "#264653", label: "Petróleo-escuro" },
  // Mais 6 tons nobres, diferentes dos de cima.
  { hex: "#1D3F6E", label: "Safira" },
  { hex: "#6B0F2B", label: "Granada" },
  { hex: "#0B4F3A", label: "Jade" },
  { hex: "#CBB889", label: "Champanhe" },
  { hex: "#4B2E5E", label: "Ametista" },
  { hex: "#A15C3E", label: "Cobre" },
];
