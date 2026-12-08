import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createServiceClient } from "@/lib/supabase/service";
import { CadastroFlow } from "./CadastroFlow";

/** Página do QR de mesa, conta ou balcão: cadastro de 10 segundos. Fora das buscas. */
async function carregar(slug: string) {
  const { data } = await createServiceClient().from("businesses").select("id, name, slug, logo_url").eq("slug", slug).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const n = await carregar(slug);
  return { title: n ? `Ganhe benefícios · ${n.name}` : "Orbibox", robots: { index: false, follow: false } };
}

export default async function CadastroPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ o?: string }> }) {
  const { slug } = await params;
  const { o } = await searchParams;
  const n = await carregar(slug);
  if (!n) notFound();
  const origem = o === "conta" || o === "balcao" || o === "delivery" ? o : "mesa";
  return <CadastroFlow businessId={n.id} slug={n.slug} nome={n.name} logoUrl={n.logo_url} origem={origem} />;
}
