import { createClient } from "@/lib/supabase/server";
import { getCurrentBusinessId } from "@/lib/business";
import { APP_URL } from "@/lib/appUrl";
import { ClubeAdmin, type MembroLinha } from "./ClubeAdmin";
import { FidelidadeAdmin, type MovLinha } from "./FidelidadeAdmin";

/** Primeiro instante do mês no horário de Brasília (fora do componente, por causa da regra de pureza). */
function inicioDoMes(): string {
  const p = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return new Date(`${p.slice(0, 7)}-01T00:00:00-03:00`).toISOString();
}

export default async function ClubePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const businessId = (await getCurrentBusinessId(user!.id))!;
  const mes = inicioDoMes();

  const [{ data: neg }, { data: cfgClube }, { data: membros }, { data: usos }, { data: cfgFid }, { data: premios }, { data: movs }] = await Promise.all([
    supabase.from("businesses").select("name, slug").eq("id", businessId).maybeSingle(),
    supabase.from("clube_config").select("*").eq("business_id", businessId).maybeSingle(),
    supabase.from("clube_membros").select("id, lead_id, status, valido_ate, created_at").eq("business_id", businessId).order("created_at", { ascending: false }),
    supabase.from("clube_usos").select("membro_id, atendente, valor").eq("business_id", businessId).gte("created_at", mes),
    supabase.from("fidelidade_config").select("*").eq("business_id", businessId).maybeSingle(),
    supabase.from("fidelidade_premios").select("*").eq("business_id", businessId).order("pontos"),
    supabase.from("fidelidade_movimentos").select("lead_id, pontos, tipo, premio, atendente, created_at").eq("business_id", businessId).order("created_at", { ascending: false }).limit(15),
  ]);

  const idsLeads = [...new Set([...(membros ?? []).map((m) => m.lead_id), ...(movs ?? []).map((m) => m.lead_id)])];
  const { data: leads } = idsLeads.length
    ? await supabase.from("leads").select("id, name, whatsapp, cartao_token").in("id", idsLeads)
    : { data: [] as { id: string; name: string | null; whatsapp: string; cartao_token: string }[] };
  const porLead = new Map((leads ?? []).map((l) => [l.id, l]));

  const usosPorMembro = new Map<string, number>();
  const porAtendente = new Map<string, number>();
  let custo = 0;
  for (const u of usos ?? []) {
    usosPorMembro.set(u.membro_id, (usosPorMembro.get(u.membro_id) ?? 0) + 1);
    porAtendente.set(u.atendente, (porAtendente.get(u.atendente) ?? 0) + 1);
    custo += Number(u.valor);
  }

  const linhas: MembroLinha[] = (membros ?? []).map((m) => {
    const l = porLead.get(m.lead_id);
    return { id: m.id, nome: l?.name ?? null, whatsapp: l?.whatsapp ?? "", token: l?.cartao_token ?? "", status: m.status, validoAte: m.valido_ate, usos: usosPorMembro.get(m.id) ?? 0 };
  });
  const extrato: MovLinha[] = (movs ?? []).map((m) => ({
    nome: porLead.get(m.lead_id)?.name ?? "Cliente", pontos: m.pontos, tipo: m.tipo, premio: m.premio, atendente: m.atendente, em: m.created_at,
  }));

  return (
    <div className="flex flex-col">
      <h1 className="font-[family-name:var(--font-manrope)] text-[30px] font-medium tracking-[-0.02em]">Clube e pontos</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
        Dê motivo para o cliente voltar. A baixa é feita no Balcão, sempre com o nome de quem liberou.
      </p>

      <h2 className="mt-7 text-[13px] font-medium uppercase tracking-wide text-text-tertiary">Clube 2 por 1</h2>
      <ClubeAdmin
        businessId={businessId}
        slug={neg?.slug ?? ""}
        nomeNegocio={neg?.name ?? "nosso restaurante"}
        appUrl={APP_URL}
        config={cfgClube ?? null}
        membros={linhas}
        painel={{
          ativos: linhas.filter((m) => m.status === "ativo").length,
          usos: (usos ?? []).length,
          custo,
          atendentes: [...porAtendente.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4),
        }}
      />

      <h2 className="mt-9 text-[13px] font-medium uppercase tracking-wide text-text-tertiary">Pontos</h2>
      <FidelidadeAdmin
        businessId={businessId}
        slug={neg?.slug ?? ""}
        config={cfgFid ?? null}
        premios={premios ?? []}
        extrato={extrato}
      />
    </div>
  );
}
