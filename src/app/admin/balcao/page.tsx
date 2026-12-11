import { createClient } from "@/lib/supabase/server";
import { getCurrentBusinessId } from "@/lib/business";
import { APP_URL } from "@/lib/appUrl";
import { Balcao } from "./Balcao";

export default async function BalcaoPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const businessId = (await getCurrentBusinessId(user!.id))!;

  const [{ data: neg }, { data: fid }, { data: clube }, { data: premios }] = await Promise.all([
    supabase.from("businesses").select("name, slug").eq("id", businessId).maybeSingle(),
    supabase.from("fidelidade_config").select("ativo, pontos_por_visita").eq("business_id", businessId).maybeSingle(),
    supabase.from("clube_config").select("ativo, nome").eq("business_id", businessId).maybeSingle(),
    supabase.from("fidelidade_premios").select("id, nome, pontos").eq("business_id", businessId).eq("ativo", true).order("pontos"),
  ]);

  const pontosAtivo = !!fid?.ativo;
  const clubeAtivo = !!clube?.ativo;

  return (
    <div className="flex flex-col">
      <h1 className="font-[family-name:var(--font-manrope)] text-[30px] font-medium tracking-[-0.02em]">Balcão</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
        Procure o cliente pelo nome, telefone ou leia o QR do cartão dele.
      </p>
      {!pontosAtivo && !clubeAtivo && (
        <p className="mt-4 rounded-[22px] bg-surface-soft p-4 text-[14px] leading-relaxed text-text-secondary">
          Ligue os pontos ou o clube em Clube e pontos para usar o balcão.
        </p>
      )}
      <Balcao
        businessId={businessId}
        slug={neg?.slug ?? ""}
        nomeNegocio={neg?.name ?? "nosso restaurante"}
        appUrl={APP_URL}
        pontosAtivo={pontosAtivo}
        porVisita={fid?.pontos_por_visita ?? 10}
        clubeAtivo={clubeAtivo}
        nomeClube={clube?.nome ?? "Clube 2 por 1"}
        premios={premios ?? []}
        tokenInicial={c ?? ""}
      />
    </div>
  );
}
