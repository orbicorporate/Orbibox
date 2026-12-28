import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { lerPdfs, lerSecoes } from "@/lib/cardapio";
import { nomeFeriado } from "@/lib/feriados";
import { capaDoItem, isVideoUrl } from "@/lib/showcase";
import { filterLive } from "@/lib/scheduling";
import { createServiceClient } from "@/lib/supabase/service";
import { appPorId, appsAtivos, linkDoApp } from "@/lib/delivery";
import { fotosDoItem, lerLista } from "@/lib/lista";
import { lerAnexos, tituloPadraoAnexo } from "@/lib/anexo";
import { lerMateriais } from "@/lib/materiais";
import type { Dados } from "./base";
import { VitrineNova } from "./VitrineNova";

export const metadata: Metadata = {
  title: "Jardineira Grill · novo design",
  robots: { index: false, follow: false },
};

const NEGOCIO = "b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b";
const FOTOS = `https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/${NEGOCIO}`;
/** Foto da própria casa para o voucher que ainda não tem imagem no cadastro. */
const FOTO_CAIPIRINHA = `${FOTOS}/1792418342491-dnr7oq.jpg`;
/** Capa do Rodízio no formato deitado, a mesma usada no case da página inicial do Orbibox. */
const FOTO_RODIZIO = `${FOTOS}/1791454523691-dhp6d5.jpg`;

const PAGAMENTO: Record<string, string> = { credito: "Crédito", debito: "débito", pix: "Pix", dinheiro: "dinheiro", boleto: "boleto", parcelado: "parcelado" };

/** Horário da casa: segunda a sábado 12h às 23h, domingos e feriados 12h às 22h. */
function situacao() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  const dia = `${g("year")}-${g("month")}-${g("day")}`;
  const hora = Number(g("hour"));
  const fecha = new Date(`${dia}T12:00:00Z`).getUTCDay() === 0 || nomeFeriado(dia) ? 22 : 23;
  const aberto = hora >= 12 && hora < fecha;
  return { dia, aberto, texto: aberto ? `Aberto até ${fecha}h` : hora < 12 ? "Abre hoje às 12h" : "Abre amanhã às 12h" };
}

/** Ceia de Natal some sozinha depois do dia 25, para a vitrine não anunciar festa que já passou. */
const jaPassou = (titulo: string, dia: string) => /natal/i.test(titulo) && dia.slice(5) > "12-25";

function listaDe(raw: unknown): Dados["itens"][number]["lista"] {
  const l = lerLista(raw);
  const itens = (l?.itens ?? []).filter((x) => x.nome.trim()).map((x) => ({ id: x.id, nome: x.nome.trim(), descricao: x.descricao?.trim() || null, preco: x.preco ?? null, fotos: fotosDoItem(x), esgotado: !!x.esgotado }));
  return l && itens.length ? { titulo: l.titulo.trim() || "Opções", itens } : null;
}
const DO_BOTAO: Record<string, string> = { reserva: "reservar", whatsapp: "whatsapp", cupom: "voucher", gift: "presente", endereco: "rota", cardapio: "cardapio", delivery: "delivery", materiais: "materiais", avaliar: "avaliar", zara: "orbi" };
const DA_CAIXA: Record<string, string> = { agent: "orbi", campaign: "presente", content: "casa" };
/** Os botões ligados no painel, na ordem de lá, viram as bolinhas da página inicial. */
function bolinhasDoPainel(caixas: { id: string; box_type: string; title: string | null; config: unknown }[]): Pick<Dados, "bolinhas" | "links"> {
  const bolinhas: string[] = [], links: Dados["links"] = [];
  let temSite = false;
  for (const b of caixas) {
    const c = (b.config ?? {}) as { action?: string; url?: string; label?: string };
    let id = b.box_type === "custom" ? DO_BOTAO[c.action ?? ""] : DA_CAIXA[b.box_type];
    if (b.box_type === "custom" && c.action === "link" && c.url) {
      if (/^https:\/\/(www\.)?instagram\.com\//.test(c.url)) id = "instagram";
      else if (!temSite && /site/i.test(c.label ?? "")) { id = "site"; temSite = true; }
      else { id = `link:${b.id}`; links.push({ id, nome: c.label?.trim() || b.title?.trim() || "Link", url: /^https?:/i.test(c.url) ? c.url : `https://${c.url}` }); }
    }
    if (id && !bolinhas.includes(id)) bolinhas.push(id);
  }
  return { bolinhas, links };
}

/** Página de teste do novo visual. Só lê os dados reais da Jardineira; nenhum fluxo daqui grava nada. */
export default async function JardineiraNovoDesign() {
  const sb = await createClient();
  // As funções do clube ainda não estão nos tipos gerados do banco.
  const rpc = (nome: string, args: Record<string, string>) => (sb.rpc as unknown as (n: string, a: Record<string, string>) => PromiseLike<{ data: unknown }>).call(sb, nome, args);
  const [neg, itens, botoes, vouchers, gift, reserva, orbi, resumo, avaliacoes] = await Promise.all([
    sb.from("businesses").select("name, slug, logo_url, address, contact_whatsapp, contact_phone, contact_site, about_business, differentials_cards, payment_methods").eq("id", NEGOCIO).maybeSingle(),
    sb.from("content_items").select("id, title, description, price, image_url, gallery_urls, starts_at, ends_at, lista, highlights, images").eq("business_id", NEGOCIO).eq("status", "published").order("position", { ascending: true }),
    sb.from("smart_boxes").select("id, box_type, title, config").eq("business_id", NEGOCIO).eq("is_active", true).order("position", { ascending: true }),
    sb.from("vouchers").select("id, title, description, image_url, expires_hours, quantity_total, quantity_claimed").eq("business_id", NEGOCIO).eq("is_active", true).eq("privado", false).order("created_at", { ascending: false }),
    sb.from("gift_settings").select("enabled, art_url, min_value_cents").eq("business_id", NEGOCIO).maybeSingle(),
    sb.from("reservas_config").select("dias, abre, fecha, intervalo_min, max_pessoas, dias_a_frente, antecedencia_min, aviso, datas_fechadas, fechar_feriados").eq("business_id", NEGOCIO).maybeSingle(),
    // Só membros leem agent_configs; a página pública usa apenas as perguntas sugeridas, como na vitrine atual.
    createServiceClient().from("agent_configs").select("suggested_questions").eq("business_id", NEGOCIO).maybeSingle(),
    rpc("clube_resumo", { p_business: NEGOCIO }),
    rpc("clube_avaliacoes", { p_business: NEGOCIO }),
  ]);
  if (!neg.data) notFound();

  const agora = situacao();
  const botao = (acao: string) => (botoes.data ?? []).map((b) => b.config).find((c) => (c as { action?: string } | null)?.action === acao);
  const cardapio = botao("cardapio");
  const r = resumo.data as { fas?: number; avaliacoes?: number; nota?: number | string | null } | null;
  const fone = (neg.data.contact_phone ?? "").replace(/\D/g, "");

  const dados: Dados = {
    id: NEGOCIO,
    nome: neg.data.name,
    slug: neg.data.slug,
    logo: neg.data.logo_url,
    endereco: neg.data.address,
    whatsapp: neg.data.contact_whatsapp,
    instagram: (botoes.data ?? []).map((b) => (b.config as { url?: string } | null)?.url ?? "").find((u) => /^https:\/\/(www\.)?instagram\.com\//.test(u)) ?? null,
    site: neg.data.contact_site ? (/^https?:/i.test(neg.data.contact_site) ? neg.data.contact_site : `https://${neg.data.contact_site}`) : null,
    telefone: fone.length >= 10 ? `+${fone.length <= 11 ? "55" : ""}${fone}` : null,
    sobre: neg.data.about_business?.trim() || null,
    diferenciais: ((Array.isArray(neg.data.differentials_cards) ? neg.data.differentials_cards : []) as { title?: string; description?: string }[]).filter((c) => c?.title?.trim()).map((c) => ({ titulo: c.title!.trim(), texto: c.description?.trim() || null })),
    pagamentos: ((neg.data.payment_methods ?? []) as string[]).map((p) => PAGAMENTO[p] ?? p),
    perguntas: ((orbi.data?.suggested_questions ?? []) as string[]).slice(0, 4),
    nota: r?.nota == null || !r.avaliacoes ? null : Number(r.nota),
    avaliacoes: r?.avaliacoes ?? 0,
    fas: r?.fas ?? 0,
    depoimentos: ((avaliacoes.data ?? []) as { id: string; nome: string | null; nota: number; comentario: string | null }[]).filter((a) => a.comentario?.trim()).map((a) => ({ id: a.id, nome: a.nome ?? "Cliente", nota: a.nota, texto: a.comentario!.trim() })),
    ...bolinhasDoPainel(botoes.data ?? []),
    delivery: appsAtivos((botao("delivery") as { apps?: unknown } | undefined)?.apps).map((a) => ({ id: a.id, nome: appPorId(a.id)!.nome, url: linkDoApp(a)! })),
    materiais: lerMateriais(botao("materiais")).map((m) => ({ id: m.id, titulo: m.titulo, descricao: m.descricao, url: m.url, contato: m.acesso === "contato" })),
    // Exemplo de design: o clube e os pontos ainda não são abertos ao público na Jardineira.
    clube: { nome: "Clube 2 por 1", usos: 4 },
    aberto: agora.aberto,
    horario: agora.texto,
    itens: filterLive(itens.data ?? [])
      .filter((i) => !jaPassou(i.title, agora.dia))
      .map((i) => {
        const rodizio = /rod[ií]zio/i.test(i.title);
        const capa = rodizio ? FOTO_RODIZIO : capaDoItem(i.image_url, i.gallery_urls);
        return {
          id: i.id,
          titulo: i.title.trim(),
          descricao: i.description?.trim() || null,
          // O valor do rodízio não fica público: só entra preço que está no cadastro do item.
          preco: i.price == null ? null : Number(i.price),
          destaques: (Array.isArray(i.highlights) ? (i.highlights as unknown[]) : []).filter((h): h is string => typeof h === "string" && !!h.trim()),
          anexos: lerAnexos(i.images).map((a) => ({ url: a.url, nome: a.titulo.trim() || tituloPadraoAnexo(a.tipo) })),
          lista: listaDe(i.lista),
          fotos: Array.from(new Set([capa, ...(i.gallery_urls ?? [])].filter((u): u is string => !!u && !isVideoUrl(u)))),
        };
      }),
    secoes: lerSecoes(cardapio)
      .map((s) => ({ id: s.id, nome: s.nome.trim(), pratos: s.itens.filter((i) => i.nome.trim()).map((i) => ({ id: i.id, nome: i.nome.trim(), descricao: i.descricao?.trim() || null, foto: i.foto || null, preco: i.preco ?? null })) }))
      .filter((s) => s.pratos.length > 0),
    pdf: lerPdfs(cardapio)[0]?.url ?? null,
    vouchers: (vouchers.data ?? []).map((v) => ({
      id: v.id,
      titulo: v.title,
      descricao: v.description,
      foto: v.image_url ?? (/caipirinha/i.test(v.title) ? FOTO_CAIPIRINHA : null),
      dias: v.expires_hours ? Math.max(1, Math.round(v.expires_hours / 24)) : null,
      total: v.quantity_total,
      restam: v.quantity_total == null ? null : Math.max(0, v.quantity_total - (v.quantity_claimed ?? 0)),
    })),
    gift: gift.data?.enabled ? { foto: gift.data.art_url, minimo: Math.round(gift.data.min_value_cents / 100) } : null,
    reserva: (reserva.data as Dados["reserva"]) ?? null,
  };

  return <VitrineNova d={dados} />;
}
