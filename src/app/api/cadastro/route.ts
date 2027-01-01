import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { limitar } from "@/lib/apiGuard";
import { digitosBR } from "@/lib/telefone";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORIGENS = ["mesa", "conta", "balcao", "delivery"] as const;

/**
 * Cadastro rápido de quem chegou pelo QR do restaurante (mesa, conta, balcão).
 * Cria ou atualiza o contato, guarda o aceite de mensagens (só vale se a pessoa marcou)
 * e registra a visita. Chama a função do banco só pelo servidor.
 */
export async function POST(req: NextRequest) {
  const bloqueio = limitar(req, "cadastro", 12);
  if (bloqueio) return bloqueio;
  try {
    const b = await req.json();
    const businessId = String(b.businessId ?? "");
    if (!UUID.test(businessId)) return NextResponse.json({ error: "Negócio inválido." }, { status: 400 });
    const origem = (ORIGENS as readonly string[]).includes(b.origem) ? (b.origem as string) : "mesa";
    const nome = typeof b.nome === "string" ? b.nome.trim().slice(0, 80) : "";
    if (nome.length < 2) return NextResponse.json({ error: "Conta seu nome para a gente te conhecer." }, { status: 400 });
    const digitos = digitosBR(String(b.whatsapp ?? ""));
    if (!digitos) return NextResponse.json({ error: "Confere o número, precisa de DDD." }, { status: 400 });
    const dia = Number.isInteger(b.dia) && b.dia >= 1 && b.dia <= 31 ? b.dia : null;
    const mes = Number.isInteger(b.mes) && b.mes >= 1 && b.mes <= 12 ? b.mes : null;

    const svc = createServiceClient();
    const { data: neg } = await svc.from("businesses").select("id").eq("id", businessId).maybeSingle();
    if (!neg) return NextResponse.json({ error: "Negócio não encontrado." }, { status: 404 });

    // Pela página pública não é visita à loja: entra como contato, sem somar visita.
    if (b.origem === "site") {
      const { data: leadId, error: erroLead } = await svc.rpc("upsert_lead", { p_business_id: businessId, p_whatsapp: digitos, p_name: nome, p_source: "vitrine", p_session_id: null, p_interest: "novidades" } as never);
      if (erroLead || !leadId) return NextResponse.json({ error: "Não consegui salvar agora." }, { status: 500 });
      const extra = { ...(b.aceite === true ? { aceite_mensagens: true, aceite_em: new Date().toISOString() } : {}), ...(dia && mes ? { aniversario_dia: dia, aniversario_mes: mes } : {}) };
      if (Object.keys(extra).length) {
        const { error: erroExtra } = await svc.from("leads").update(extra as never).eq("id", String(leadId)).eq("business_id", businessId);
        if (erroExtra) return NextResponse.json({ error: "Não consegui salvar agora." }, { status: 500 });
      }
      return NextResponse.json({ ok: true, novo: true, visitas: 0 });
    }

    const { data, error } = await svc.rpc("cadastro_qr", {
      p_business_id: businessId,
      p_whatsapp: digitos,
      p_name: nome,
      p_origem: origem,
      p_aceite: b.aceite === true,
      p_dia: dia,
      p_mes: mes,
    });
    const r = data as { ok?: boolean; novo?: boolean; visitas?: number } | null;
    if (error || !r?.ok) return NextResponse.json({ error: "Não consegui salvar agora." }, { status: 500 });
    return NextResponse.json({ ok: true, novo: !!r.novo, visitas: r.visitas ?? 1 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Falha ao salvar o cadastro." }, { status: 500 });
  }
}
