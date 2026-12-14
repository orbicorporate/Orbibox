const LINK = "orbibox.app/suamarca";

function Icone({ d }: { d: string[] }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d.map((x) => <path key={x} d={x} />)}
    </svg>
  );
}

/** Pequena amostra de como o link aparece em cada lugar. */
function Amostra({ id }: { id: string }) {
  switch (id) {
    case "stories":
      return (
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2.5 text-[12px] whitespace-nowrap shadow-[0_10px_24px_-12px_rgba(17,19,24,0.4)] ring-1 ring-black/[0.05]">
          <span className="orbi-gradient h-4 w-4 rounded-full" aria-hidden />{LINK}
        </span>
      );
    case "vouchers":
      return (
        <span className="inline-flex items-center gap-2 rounded-full bg-on-background px-4 py-2.5 text-[13px] text-white">
          15% no primeiro pedido <span aria-hidden>→</span>
        </span>
      );
    case "whatsapp":
      return (
        <span className="inline-block rounded-[18px] rounded-bl-[6px] bg-[#DDF5E3] px-4 py-2.5 text-[13px]">
          Oi! Veja nosso cardápio e fale com a Orbi: {LINK}
        </span>
      );
    case "anuncios":
      return (
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[13px] ring-1 ring-black/[0.08]">
          <span className="rounded-full bg-[#F97316] px-2 py-0.5 text-[11px] text-white">Anúncio</span><span className="whitespace-nowrap">Saiba mais</span> <span aria-hidden>→</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2.5 text-[12px] whitespace-nowrap ring-1 ring-black/[0.08]">
          <span className="text-text-secondary">Link</span>{LINK}
        </span>
      );
  }
}

const CANAIS: { id: string; cor: string; nome: string; texto: string; icone: string[] }[] = [
  { id: "stories", cor: "#8B5CF6", nome: "Link nos stories", texto: "O cliente toca no link e já conversa com a Orbi.", icone: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M9 12h6", "M12 9v6"] },
  { id: "vouchers", cor: "#E11D48", nome: "Vouchers", texto: "Compartilhe uma oferta e traga o cliente de volta hoje.", icone: ["M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 0 0-6V6H3Z", "M14 6v12"] },
  { id: "whatsapp", cor: "#22A559", nome: "WhatsApp", texto: "Mande nas conversas e nos grupos. A Orbi atende quem chegar.", icone: ["M4 20l1.4-4.2A8 8 0 1 1 8.2 18.6L4 20Z"] },
  { id: "bio", cor: "#3B82F6", nome: "Link na bio", texto: "Um endereço só no Instagram, com vitrine, reservas e atendimento.", icone: ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"] },
  { id: "anuncios", cor: "#F97316", nome: "Anúncios", texto: "Use o link nos anúncios do Instagram e do Google. A Orbi atende quem clicar.", icone: ["M3 11v3a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z", "M15.5 9a4 4 0 0 1 0 6", "M18 6.5a8 8 0 0 1 0 11"] },
];

export function Divulgar() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
      {CANAIS.map((c) => (
        <div key={c.id} className="flex min-h-[320px] flex-col justify-between rounded-[28px] bg-white p-5 ring-1 ring-black/[0.05]">
          <div>
            <span style={{ backgroundColor: c.cor }} className="flex h-12 w-12 items-center justify-center rounded-full text-white"><Icone d={c.icone} /></span>
            <h3 className="mt-5 font-[family-name:var(--font-manrope)] text-[22px] font-normal leading-tight tracking-[-0.02em]">{c.nome}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-text-secondary">{c.texto}</p>
          </div>
          <div className="mt-6"><Amostra id={c.id} /></div>
        </div>
      ))}
    </div>
  );
}
