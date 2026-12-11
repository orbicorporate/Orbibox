import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createServiceClient } from "@/lib/supabase/service";
import { APP_URL } from "@/lib/appUrl";
import { CartaoView, type Cartao } from "./CartaoView";

export const metadata: Metadata = { title: "Meu cartão", robots: { index: false, follow: false } };

/** Cartão do cliente. O link vem do dono por WhatsApp e o token é a chave de acesso. */
export default async function CartaoPage({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params;
  const { data } = await createServiceClient().rpc("cartao_publico", { p_token: token });
  const c = data as Cartao | null;
  if (!c || c.slug !== slug) notFound();
  return <CartaoView c={c} token={token} appUrl={APP_URL} />;
}
