import { ehDonoOuAdmin } from "@/lib/business";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { carregarVitrine } from "./vitrine/dados";
import { rotaDoEndereco } from "./vitrine/rota";
import { Vitrine } from "./vitrine/Vitrine";
import { APP_URL } from "@/lib/appUrl";

/** Ícone da aba e da tela de início: o logo da marca (rota /[slug]/icone), com tamanho e tipo declarados para o navegador não preferir outro. */
function iconesDe(slug: string): Metadata["icons"] {
  return {
    icon: [{ url: `/${slug}/icone`, sizes: "192x192", type: "image/png" }],
    apple: [{ url: `/${slug}/icone`, sizes: "192x192", type: "image/png" }],
  };
}

/**
 * Preview do link (Open Graph), o que aparece quando alguém cola o link do
 * Orbibox no WhatsApp, Instagram, etc. WhatsApp só mostra imagem estática
 * (nada de animação), então usamos, nesta ordem: a capa da Vitrine, depois o
 * logotipo do negócio. A esfera animada da Orbi fica só dentro do app.
 */
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ v?: string; cardapio?: string; clube?: string; de?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { v: voucherId, cardapio, clube, de } = await searchParams;
  const supabase = await createClient();
  const { data: b } = await supabase
    .from("businesses")
    .select("name, about_business, logo_url, vitrine_cover_url, vitrine_cover_urls, share_image_url, share_description")
    .eq("slug", slug)
    .maybeSingle();

  if (!b) return { title: "Orbibox" };

  // Link de um voucher específico (?v=ID): a capinha é o próprio voucher.
  // Voucher inexistente, pausado ou de outro negócio cai no preview normal.
  if (voucherId && /^[0-9a-f-]{36}$/i.test(voucherId)) {
    const { data: bid } = await supabase.from("businesses").select("id").eq("slug", slug).maybeSingle();
    const { data: v } = bid
      ? await supabase
          .from("vouchers")
          .select("title, discount_type, discount_value")
          .eq("id", voucherId)
          .eq("business_id", bid.id)
          .eq("is_active", true)
          .maybeSingle()
      : { data: null };
    if (v) {
      const imagem = `/${slug}/voucher-og/${voucherId}`;
      const titulo = `${v.title} · ${b.name}`;
      const desc = "Toque para pegar seu voucher.";
      return {
        title: titulo,
        description: desc,
        manifest: `/${slug}/manifest.webmanifest`,
        icons: iconesDe(slug),
        openGraph: { title: titulo, description: desc, type: "website", images: [{ url: imagem, width: 1200, height: 630 }] },
        twitter: { card: "summary_large_image", title: titulo, description: desc, images: [imagem] },
      };
    }
  }

  const capa = b.share_image_url || b.vitrine_cover_url || (Array.isArray(b.vitrine_cover_urls) && b.vitrine_cover_urls[0]) || b.logo_url || `/${slug}/opengraph-image`;
  // Curto de propósito: o preview do WhatsApp mostra a descrição em uma linha.
  const fonteDescricao = b.share_description?.trim() || b.about_business?.trim() || `Conheça ${b.name}, produtos, serviços e contato num só link.`;
  // Uma linha só no WhatsApp: cabe uns 38 caracteres, então corta na última palavra inteira.
  const descricao = fonteDescricao.length > 38
    ? `${fonteDescricao.slice(0, 36).replace(/[\s,.;:]+\S*$/, "").replace(/[\s,.;:]+$/, "")}…`
    : fonteDescricao;
  // Título do preview do link, o convite vem antes do nome, não só o nome cru.
  // Quando quem compartilha é o público (link com ?de=publico), o convite vem de um cliente, não da marca.
  const tituloPreview = (de === "p" || de === "publico") ? `Confere isso no Orbibox da ${b.name}` : `Visite nosso Orbibox - ${b.name}`;

  // Link de pedido de avaliação (?clube=avaliar): direto ao ponto, sem "visite".
  if (clube === "avaliar") {
    const titulo = "Queremos sua avaliação no nosso Orbibox";
    const desc = b.name.length > 38 ? `${b.name.slice(0, 36).trim()}…` : b.name;
    return {
      title: titulo,
      description: desc,
      manifest: `/${slug}/manifest.webmanifest`,
        icons: iconesDe(slug),
      openGraph: { title: titulo, description: desc, type: "website", images: [{ url: capa }] },
      twitter: { card: "summary_large_image", title: titulo, description: desc, images: [capa] },
    };
  }

  // Link do cardápio (?cardapio=1): mesma capa, título e frase do cardápio.
  if (cardapio === "1") {
    const titulo = `Cardápio · ${b.name}`;
    const desc = "Veja os pratos e preços.";
    return {
      title: titulo,
      description: desc,
      manifest: `/${slug}/manifest.webmanifest`,
        icons: iconesDe(slug),
      openGraph: { title: titulo, description: desc, type: "website", images: [{ url: capa }] },
      twitter: { card: "summary_large_image", title: titulo, description: desc, images: [capa] },
    };
  }

  return {
    title: b.name,
    description: descricao,
    alternates: { canonical: `/${slug}` },
    manifest: `/${slug}/manifest.webmanifest`,
        icons: iconesDe(slug),
    openGraph: {
      title: tituloPreview,
      description: descricao,
      type: "website",
      images: [{ url: capa }],
    },
    twitter: {
      card: "summary_large_image",
      title: tituloPreview,
      description: descricao,
      images: [capa],
    },
  };
}

export default async function VisitorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const q = new URLSearchParams(Object.entries(await searchParams).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
  const supabase = await createClient();

  const { data: business } = await supabase
    .from("businesses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!business) notFound();

  // O dono pode estar logado navegando o próprio link, se for, mostramos
  // um atalho de volta pro painel em vez de forçar sair e digitar /admin.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = await ehDonoOuAdmin(user?.id, business.id);

  // Dados estruturados para buscadores e IAs: só o que a página pública já mostra.
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    url: `${APP_URL}/${business.slug}`,
  };
  if (business.about_business) ld.description = String(business.about_business).slice(0, 300);
  if (business.logo_url) ld.image = business.logo_url;
  if (business.address) ld.address = { "@type": "PostalAddress", streetAddress: business.address };
  if (business.contact_phone) ld.telephone = business.contact_phone;
  if (business.instagram_handle) ld.sameAs = [`https://instagram.com/${String(business.instagram_handle).replace(/^@/, "")}`];
  const ldJson = JSON.stringify(ld).replace(/</g, "\\u003c");

  const previa = q.get("preview") === "1";
  const dados = await carregarVitrine(supabase, business, { voucher: q.get("v"), dono: isOwner && !previa });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson }} />
      <Vitrine d={dados} inicial={rotaDoEndereco(`/${slug}`, q)} dono={isOwner} previa={previa} editar={q.get("editar") === "1"} />
    </>
  );
}
