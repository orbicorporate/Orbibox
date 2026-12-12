import { createClient } from "@/lib/supabase/server";
import { getCurrentBusinessId } from "@/lib/business";
import { APP_URL } from "@/lib/appUrl";
import { QRCodeButton } from "@/components/ui/QRCodeButton";
import { CicloClientes } from "./CicloClientes";

const ROTULOS: Record<string, { titulo: string; desc: string }> = {
  mesa: { titulo: "QR da mesa", desc: "Cola na mesa ou no suporte do cardápio" },
  conta: { titulo: "QR da conta", desc: "Vai junto da conta, na hora de pagar" },
  balcao: { titulo: "QR do balcão", desc: "Para o caixa e o balcão de retirada" },
};

/** Instante de N dias atrás (fora do componente, a leitura do relógio não entra na regra de pureza). */
function haDias(n: number): string {
  return new Date(Date.now() - n * 86400000).toISOString();
}

export default async function CadastroAdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const businessId = (await getCurrentBusinessId(user!.id))!;
  const { data: neg } = await supabase.from("businesses").select("name, slug").eq("id", businessId).maybeSingle();

  const desde7 = haDias(7);
  const [{ count: total }, { count: aceitaram }, { count: novos7 }, { data: recentes }, { data: visitas }] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("source", "qr"),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("source", "qr").eq("aceite_mensagens", true),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("source", "qr").gte("created_at", desde7),
    supabase.from("leads").select("id, name, whatsapp, origin, aceite_mensagens, created_at").eq("business_id", businessId).eq("source", "qr").order("created_at", { ascending: false }).limit(30),
    supabase.from("lead_visitas").select("lead_id").eq("business_id", businessId),
  ]);
  const cont = new Map<string, number>();
  for (const v of visitas ?? []) cont.set(v.lead_id, (cont.get(v.lead_id) ?? 0) + 1);
  const voltaram = [...cont.values()].filter((n) => n > 1).length;
  const base = `${APP_URL}/${neg?.slug}/cadastro`;

  const numeros = [
    { n: total ?? 0, t: "cadastros por QR" },
    { n: novos7 ?? 0, t: "nos últimos 7 dias" },
    { n: aceitaram ?? 0, t: "aceitaram mensagens" },
    { n: voltaram, t: "voltaram a cadastrar" },
  ];

  return (
    <div className="flex flex-col">
      <h1 className="font-[family-name:var(--font-manrope)] text-[30px] font-medium tracking-[-0.02em]">Cadastro por QR</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
        O cliente escaneia, deixa nome e WhatsApp e vira contato seu. Só recebe mensagem quem aceitar.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {numeros.map((x) => (
          <div key={x.t} className="rounded-[22px] bg-white p-4 ring-1 ring-black/[0.07]">
            <p className="font-[family-name:var(--font-manrope)] text-[28px] font-medium leading-none">{x.n}</p>
            <p className="mt-1.5 text-[12.5px] text-text-secondary">{x.t}</p>
          </div>
        ))}
      </div>

      {(total ?? 0) === 0 ? <>
      <h2 className="mt-7 flex items-center gap-2 px-1 text-[12.5px] font-medium uppercase tracking-wide text-text-secondary"><span className="h-2 w-2 rounded-full bg-[#0B8A5F]" />Seus QR codes</h2>
      <div className="mt-2 flex flex-col gap-2">
        {Object.entries(ROTULOS).map(([o, r]) => (
          <QRCodeButton key={o} url={`${base}?o=${o}`} businessName={`${neg?.name ?? "orbibox"} ${o}`} className="flex items-center justify-between rounded-[22px] bg-white p-4 text-left ring-1 ring-black/[0.07] active:scale-[.98]">
            <span>
              <span className="block text-[15px] font-medium">{r.titulo}</span>
              <span className="block text-[13px] text-text-secondary">{r.desc}</span>
            </span>
            <span className="rounded-full bg-[#111318] px-3.5 py-1.5 text-[12.5px] font-medium text-white">Ver QR</span>
          </QRCodeButton>
        ))}
      </div>

      <h2 className="mt-7 flex items-center gap-2 px-1 text-[12.5px] font-medium uppercase tracking-wide text-text-secondary"><span className="h-2 w-2 rounded-full bg-[#C8102E]" />Quem chamar hoje</h2>
      <CicloClientes businessId={businessId} nomeNegocio={neg?.name ?? "nosso restaurante"} />

      </> : <>
      <h2 className="mt-7 flex items-center gap-2 px-1 text-[12.5px] font-medium uppercase tracking-wide text-text-secondary"><span className="h-2 w-2 rounded-full bg-[#C8102E]" />Quem chamar hoje</h2>
      <CicloClientes businessId={businessId} nomeNegocio={neg?.name ?? "nosso restaurante"} />

      <h2 className="mt-7 flex items-center gap-2 px-1 text-[12.5px] font-medium uppercase tracking-wide text-text-secondary"><span className="h-2 w-2 rounded-full bg-[#0B8A5F]" />Seus QR codes</h2>
      <div className="mt-2 flex flex-col gap-2">
        {Object.entries(ROTULOS).map(([o, r]) => (
          <QRCodeButton key={o} url={`${base}?o=${o}`} businessName={`${neg?.name ?? "orbibox"} ${o}`} className="flex items-center justify-between rounded-[22px] bg-white p-4 text-left ring-1 ring-black/[0.07] active:scale-[.98]">
            <span>
              <span className="block text-[15px] font-medium">{r.titulo}</span>
              <span className="block text-[13px] text-text-secondary">{r.desc}</span>
            </span>
            <span className="rounded-full bg-[#111318] px-3.5 py-1.5 text-[12.5px] font-medium text-white">Ver QR</span>
          </QRCodeButton>
        ))}
      </div>

      </>}

      <h2 className="mt-7 flex items-center gap-2 px-1 text-[12.5px] font-medium uppercase tracking-wide text-text-secondary"><span className="h-2 w-2 rounded-full bg-[#C8102E]" />Últimos cadastros</h2>
      {(recentes ?? []).length === 0 ? (
        <p className="mt-2 rounded-[22px] bg-surface-soft p-4 text-[14px] text-text-secondary">Ainda não chegou ninguém. Imprima um QR e coloque na mesa.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {(recentes ?? []).map((l) => (
            <li key={l.id} className="flex items-center justify-between rounded-[18px] bg-white px-4 py-3 ring-1 ring-black/[0.07]">
              <span>
                <span className="block text-[14.5px] font-medium">{l.name ?? "Sem nome"}</span>
                <span className="block text-[12.5px] text-text-secondary">
                  {ROTULOS[l.origin ?? ""]?.titulo ?? "QR"} · {new Date(l.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                </span>
              </span>
              <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium bg-surface-soft ${l.aceite_mensagens ? "text-[#0B8A5F]" : "text-[#C8102E]"}`}>
                {l.aceite_mensagens ? "Aceitou mensagens" : "Sem aceite"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
