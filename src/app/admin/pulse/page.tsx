import { BloqueioGratis } from "@/components/ui/BloqueioGratis";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentBusinessId } from "@/lib/business";
import { PulseDetails } from "./PulseDetails";
import { PulseAudience } from "./PulseAudience";
import { PulseRecomendacao } from "./PulseRecomendacao";
import { PulseTabs } from "./PulseTabs";
import { TaxaConversao } from "./TaxaConversao";
import { getAccessInfoForBusiness } from "@/lib/plans";
import { PulseDateFilter } from "./PulseDateFilter";
import { PulseMarketing } from "./PulseMarketing";
import { rangeFromParams, buildSeries } from "./date-range";
import { calcularResumoSemanal } from "@/lib/resumoSemanal";
import { ResumoSemana } from "./ResumoSemana";

export default async function PulsePage({
  searchParams,
}: {
  searchParams: Promise<{ since?: string; until?: string; label?: string; aba?: string }>;
}) {
  const sp = await searchParams;
  const { since, until } = rangeFromParams(sp);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const businessId = await getCurrentBusinessId(user!.id);

  if (businessId && (await getAccessInfoForBusiness(businessId)).isFree) {
    return <BloqueioGratis recurso="Números" descricao="Veja quantas pessoas abrem a sua página, de onde vêm e o que clicam." itens={["Visitas, cliques e origem do público","Resumo da semana por e-mail","Recomendações da Orbi com base nos números"]} />;
  }  const { data: business } = await supabase
    .from("businesses")
    .select("id, slug, resumo_semanal, share_image_url, share_description, vitrine_cover_url, vitrine_cover_urls, logo_url, about_business, differentials")
    .eq("id", businessId!)
    .single();

  const { data: caixasReserva } = await supabase.from("smart_boxes").select("config, is_active").eq("business_id", business!.id).eq("box_type", "custom");
  const temReservas = (caixasReserva ?? []).some((b) => b.is_active !== false && (b.config as { action?: string } | null)?.action === "reserva");

  let visitasQuery = supabase.from("visitor_sessions").select("id", { count: "exact", head: true }).eq("business_id", business!.id);
  if (since) visitasQuery = visitasQuery.gte("started_at", since);
  if (until) visitasQuery = visitasQuery.lte("started_at", until);

  // O Supabase devolve no máximo 1000 linhas por consulta, mesmo com limit maior:
  // sem paginar, os cliques mais novos (como o WhatsApp) ficavam de fora da contagem.
  const PAGINA = 1000;
  async function todosCliques() {
    const out: { kind: string; created_at: string; content_item_id: string | null; visitor_session_id: string | null }[] = [];
    for (let de = 0; de < 100000; de += PAGINA) {
      let q = supabase.from("click_events").select("kind, created_at, content_item_id, visitor_session_id").eq("business_id", business!.id).order("created_at", { ascending: false }).range(de, de + PAGINA - 1);
      if (since) q = q.gte("created_at", since);
      if (until) q = q.lte("created_at", until);
      const { data } = await q;
      out.push(...(data ?? []));
      if (!data || data.length < PAGINA) break;
    }
    return out;
  }
  async function todasSessoes() {
    const out: { source: string | null; device: string | null }[] = [];
    for (let de = 0; de < 100000; de += PAGINA) {
      let q = supabase.from("visitor_sessions").select("source, device").eq("business_id", business!.id).order("started_at", { ascending: false }).range(de, de + PAGINA - 1);
      if (since) q = q.gte("started_at", since);
      if (until) q = q.lte("started_at", until);
      const { data } = await q;
      out.push(...(data ?? []));
      if (!data || data.length < PAGINA) break;
    }
    return out;
  }

  const [visitasRes, cliquesData, itemsRes, sessoesData] = await Promise.all([
    visitasQuery,
    todosCliques(),
    supabase.from("content_items").select("id, title, image_url, brand_label").eq("business_id", business!.id),
    todasSessoes(),
  ]);

  // Origem do tráfego e dispositivo, de onde vêm os visitantes e em que
  // aparelho. Normaliza variações (valores antigos em inglês + novos) pra não
  // aparecerem duplicados nas barras.
  const normalizaOrigem = (raw: string | null): string => {
    const s = (raw || "").toLowerCase().trim();
    if (!s || s === "direct" || s === "direto") return "Link direto";
    if (s.includes("instagram") || s === "ig" || s === "insta") return "Instagram";
    if (s.includes("google")) return "Google";
    if (s.includes("facebook") || s === "fb") return "Facebook";
    if (s.includes("tiktok")) return "TikTok";
    if (s.includes("youtube")) return "YouTube";
    if (s.includes("whatsapp") || s.includes("wa.me")) return "WhatsApp";
    if (s.includes("twitter") || s === "x.com" || s === "t.co") return "Twitter/X";
    if (s.includes("linkedin")) return "LinkedIn";
    return raw!.charAt(0).toUpperCase() + raw!.slice(1);
  };
  const normalizaDispositivo = (raw: string | null): string => {
    const s = (raw || "").toLowerCase().trim();
    if (s === "celular" || s === "mobile") return "Celular";
    if (s === "computador" || s === "desktop") return "Computador";
    if (s === "tablet") return "Tablet";
    return "Não identificado";
  };

  const porOrigem: Record<string, number> = {};
  const porDispositivo: Record<string, number> = {};
  for (const s of sessoesData) {
    const org = normalizaOrigem(s.source);
    const dev = normalizaDispositivo(s.device);
    porOrigem[org] = (porOrigem[org] ?? 0) + 1;
    porDispositivo[dev] = (porDispositivo[dev] ?? 0) + 1;
  }
  const totalSessoes = (sessoesData).length;
  const origens = Object.entries(porOrigem).sort((a, b) => b[1] - a[1]).map(([nome, count]) => ({ nome, count }));
  const dispositivos = Object.entries(porDispositivo).sort((a, b) => b[1] - a[1]).map(([nome, count]) => ({ nome, count }));

  const visitas = visitasRes.count ?? 0;
  const cliques = cliquesData;
  const itemMap: Record<string, { title: string; image_url: string | null; brand_label: string | null }> = {};
  for (const it of itemsRes.data ?? []) itemMap[it.id] = { title: it.title, image_url: it.image_url, brand_label: it.brand_label };

  const porTipo: Record<string, number> = {};
  // Quais itens específicos foram clicados dentro de cada tipo de ação , 
  // é isso que abre o detalhe ao expandir uma linha.
  const porTipoItem: Record<string, Record<string, number>> = {};
  const porItemGeral: Record<string, number> = {};
  for (const c of cliques) {
    porTipo[c.kind] = (porTipo[c.kind] ?? 0) + 1;
    if (c.content_item_id) {
      porTipoItem[c.kind] ??= {};
      porTipoItem[c.kind][c.content_item_id] = (porTipoItem[c.kind][c.content_item_id] ?? 0) + 1;
      porItemGeral[c.content_item_id] = (porItemGeral[c.content_item_id] ?? 0) + 1;
    }
  }
  const delivery = Object.entries(porTipo)
    .filter(([k]) => k.startsWith("delivery_"))
    .map(([k, count]) => ({ id: k.slice(9), count }))
    .sort((a, b) => b.count - a.count);
  const totalCliques = cliques.length;
  const topItems = Object.entries(porItemGeral)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, count]) => ({ id, count }));

  // Produto mais clicado, pra box de recomendação da Orbi.
  const topId = topItems[0]?.id;
  const topItemRec = topId && itemMap[topId]
    ? { title: itemMap[topId].title, image_url: itemMap[topId].image_url, clicks: topItems[0].count }
    : null;
  const [pulseAccess, agentCfgRes] = await Promise.all([
    getAccessInfoForBusiness(business!.id),
    supabase.from("agent_configs").select("orbi_colors").eq("business_id", business!.id).maybeSingle(),
  ]);
  const pulseOrbiColors = Array.isArray(agentCfgRes.data?.orbi_colors) && agentCfgRes.data.orbi_colors.length >= 2 ? (agentCfgRes.data.orbi_colors as string[]) : null;

  // "Pronto pra compartilhar" = tem descrição do link E uma imagem de capa.
  const bAny = business as unknown as { share_image_url?: string | null; share_description?: string | null; vitrine_cover_url?: string | null; vitrine_cover_urls?: string[] | null; logo_url?: string | null; about_business?: string | null; differentials?: string | null };
  const temCapa = !!bAny.share_image_url || !!bAny.vitrine_cover_url || (Array.isArray(bAny.vitrine_cover_urls) && bAny.vitrine_cover_urls.length > 0) || !!bAny.logo_url;
  const pulseShareReady = !!bAny.share_description?.trim() && temCapa;
  // Já contou sobre o negócio? (pra sugerir a próxima etapa)
  const sobreFeito = !!bAny.about_business?.trim() || !!bAny.differentials?.trim();

  const resumoSemana = await calcularResumoSemanal(supabase, business!.id);

  // Quantos por cento das visitas resultaram em alguma ação.
  // Conta pessoas (visitas com pelo menos uma ação), não cliques: uma pessoa
  // faz várias ações, e dividir cliques por visitas passava de 100%.
  const sessoesQueAgiram = new Set(cliques.map((c) => c.visitor_session_id).filter((s): s is string => !!s)).size;
  const taxa = visitas > 0
    ? Math.min(100, Math.round(((sessoesQueAgiram > 0 ? sessoesQueAgiram : Math.min(totalCliques, visitas)) / visitas) * 100))
    : 0;

  // Série ao longo do tempo, dias ou meses, dependendo do período filtrado.
  const { valores: porDia, labels: labelsDia } = buildSeries(cliques, since, until);
  const maxDia = Math.max(1, ...porDia);
  const w = 320, h = 90;
  const pontos = Math.max(1, porDia.length - 1);
  const path = porDia
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / pontos) * w).toFixed(1)},${(h - (v / maxDia) * h).toFixed(1)}`)
    .join(" ");

  // Páginas visitadas: aberturas, rolagem de carrossel e clique no CTA por item.
  const paginas = Object.keys(itemMap)
    .map((id) => ({
      id,
      aberturas: porTipoItem["produto"]?.[id] ?? 0,
      carrossel: porTipoItem["carrossel"]?.[id] ?? 0,
      cta: porTipoItem["cta"]?.[id] ?? 0,
    }))
    .filter((p) => p.aberturas + p.carrossel + p.cta > 0)
    .sort((a, b) => b.aberturas - a.aberturas);

  return (
    <div className="flex flex-col">
      <h1 data-tour="pulse" className="mt-2 font-[family-name:var(--font-manrope)] text-[34px] font-medium tracking-[-0.02em]">
        Números
      </h1>
      <p className="mt-1 text-[14px] text-text-secondary">Quem visitou seu link, o que tocou e o que fazer agora.</p>

      <ResumoSemana resumo={resumoSemana} businessId={business!.id} emailLigado={business!.resumo_semanal ?? true} />

      <PulseTabs
        abaInicial={sp.aba === "marketing" ? "marketing" : "visitantes"}
        visitantes={
          <div className="flex flex-col">
            <TaxaConversao taxa={taxa} visitas={visitas} totalCliques={totalCliques} businessId={business!.id} orbiColors={pulseOrbiColors} slug={business!.slug} />

            {/* Filtro de período, logo acima dos números que ele afeta. */}
            <p className="mt-6 text-[12px] uppercase tracking-wide text-text-tertiary">Período</p>
            <PulseDateFilter />

            <div className="mt-4 flex items-center justify-between rounded-[22px] bg-surface-soft px-5 py-4">
              <span className="text-[14px] text-text-secondary">Visitas</span>
              <span className="font-[family-name:var(--font-manrope)] text-[22px] font-medium">{visitas.toLocaleString("pt-BR")}</span>
            </div>

            <PulseDetails porTipo={porTipo} porTipoItem={porTipoItem} itemMap={itemMap} topItems={topItems} paginas={paginas} slug={business!.slug} delivery={delivery} temReservas={temReservas} />

            <PulseAudience origens={origens} dispositivos={dispositivos} totalSessoes={totalSessoes} />

            {totalCliques === 0 ? (
              <div className="mt-8 rounded-[28px] border border-divider bg-surface-white p-6">
                <p className="font-[family-name:var(--font-manrope)] text-[18px] font-medium">Ainda sem cliques</p>
                <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
                  Assim que alguém abrir seu link e tocar num botão ou num contato, os números aparecem aqui,
                  separados por tipo de ação.
                </p>
                <Link href="/admin/vitrine" className="mt-5 inline-flex rounded-full bg-button-primary px-6 py-3 text-[14px] font-medium text-white">
                  Revisar catálogo →
                </Link>
              </div>
            ) : (
              <div className="mt-8 rounded-[28px] border border-divider bg-surface-white p-6">
                <p className="text-[14px] text-text-secondary">{sp.label ?? "Últimos 7 dias"}</p>
                <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 w-full">
                  <path d={path} fill="none" stroke="var(--on-background)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="mt-3 flex justify-between text-[11px] text-text-tertiary">
                  {labelsDia.map((l, i) => {
                    const step = Math.ceil(labelsDia.length / 8);
                    return <span key={i}>{i % step === 0 || i === labelsDia.length - 1 ? l : ""}</span>;
                  })}
                </div>
              </div>
            )}
          </div>
        }
        marketing={
          <div className="flex flex-col">
            <PulseRecomendacao businessId={business!.id} topItem={topItemRec} hasAiChat={pulseAccess.hasAiChat} orbiColors={pulseOrbiColors} />
            <PulseMarketing businessId={business!.id} slug={business!.slug} shareReady={pulseShareReady} sobreFeito={sobreFeito} />
          </div>
        }
      />
    </div>
  );
}
