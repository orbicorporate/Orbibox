import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { lerPdfs, lerSecoes } from "@/lib/cardapio";
import { nomeFeriado } from "@/lib/feriados";
import { capaDoItem, isVideoUrl } from "@/lib/showcase";
import { filterLive } from "@/lib/scheduling";
import { VitrineNova, type Dados } from "./VitrineNova";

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

/** Página de teste do novo visual. Só lê os dados reais da Jardineira; nenhum fluxo daqui grava nada. */
export default async function JardineiraNovoDesign() {
  const sb = await createClient();
  const [neg, itens, botoes, vouchers, gift, reserva] = await Promise.all([
    sb.from("businesses").select("name, slug, logo_url, address, contact_whatsapp, about_business").eq("id", NEGOCIO).maybeSingle(),
    sb.from("content_items").select("id, title, description, price, image_url, gallery_urls, starts_at, ends_at").eq("business_id", NEGOCIO).eq("status", "published").order("position", { ascending: true }),
    sb.from("smart_boxes").select("config").eq("business_id", NEGOCIO).eq("is_active", true),
    sb.from("vouchers").select("id, title, description, image_url, expires_hours, quantity_total, quantity_claimed").eq("business_id", NEGOCIO).eq("is_active", true).eq("privado", false).order("created_at", { ascending: false }),
    sb.from("gift_settings").select("enabled, art_url, min_value_cents").eq("business_id", NEGOCIO).maybeSingle(),
    sb.from("reservas_config").select("dias, abre, fecha, intervalo_min, max_pessoas, dias_a_frente, antecedencia_min, aviso, datas_fechadas, fechar_feriados").eq("business_id", NEGOCIO).maybeSingle(),
  ]);
  if (!neg.data) notFound();

  const agora = situacao();
  const cardapio = (botoes.data ?? []).map((b) => b.config).find((c) => (c as { action?: string } | null)?.action === "cardapio");

  const dados: Dados = {
    nome: neg.data.name,
    slug: neg.data.slug,
    logo: neg.data.logo_url,
    endereco: neg.data.address,
    whatsapp: neg.data.contact_whatsapp,
    instagram: (botoes.data ?? []).map((b) => (b.config as { url?: string } | null)?.url ?? "").find((u) => /^https:\/\/(www\.)?instagram\.com\//.test(u)) ?? null,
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
