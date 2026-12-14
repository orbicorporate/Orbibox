import type { CSSProperties, ReactNode } from "react";
import { OrbiOrb } from "@/components/orbi/OrbiOrb";

/**
 * Cartões flutuantes que reproduzem telas do app, com fotos reais de clientes.
 * Sempre sólidos (não translúcidos), sem negrito, cantos bem arredondados.
 */
const FOTO = {
  moqueca: "/clientes/papinhas/moqueca-de-peixe-com-batata-corada.jpg",
  almondegas: "/clientes/papinhas/almondegas-com-couve.jpg",
  massa: "/clientes/papinhas/macarrao-a-bolonhesa.jpg",
  batata: "/clientes/bernamoema/acompanhamentos/batata-gratinada-500g.jpg",
  rosti: "/clientes/bernamoema/acompanhamentos/rosti-com-bacon-400g.jpg",
  agua: "/clientes/dias-davila/500ml-sem-gas.webp",
  brigadeiro: "/clientes/stuppendo/brigadeiros-doces-finos.jpg",
};

const SOMBRA = "shadow-[0_26px_50px_-24px_rgba(17,19,24,0.42),0_2px_6px_rgba(17,19,24,0.06)]";

function Flutua({ children, className = "", style, atraso = 0, giro = 0 }: { children: ReactNode; className?: string; style?: CSSProperties; atraso?: number; giro?: number }) {
  return (
    <div className={`absolute ${className}`} style={{ ...style, transform: `rotate(${giro}deg)` }}>
      <div className="lp-float" style={{ animationDelay: `${atraso}s` }}>{children}</div>
    </div>
  );
}

function Img({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}

export function CardProduto({ foto, nome, detalhe, preco, className = "" }: { foto: string; nome: string; detalhe: string; preco: string; className?: string }) {
  return (
    <div className={`w-full rounded-[22px] bg-surface-white p-2 text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <Img src={foto} className="aspect-[4/3] w-full rounded-[16px]" />
      <div className="px-1.5 pb-1 pt-2.5">
        <p className="truncate text-[13px] leading-tight">{nome}</p>
        <p className="mt-0.5 truncate text-[11px] text-text-tertiary">{detalhe}</p>
        <div className="mt-2.5 flex items-center justify-between">
          <span className="text-[14px]">{preco}</span>
          <span className="rounded-full bg-on-background px-3 py-1.5 text-[11px] text-white">Ver item</span>
        </div>
      </div>
    </div>
  );
}

export function CardVoucher({ className = "" }: { className?: string }) {
  return (
    <div className={`relative w-full overflow-hidden rounded-[22px] bg-surface-white text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <div className="relative flex items-center gap-3 p-3">
        <Img src={FOTO.massa} className="h-14 w-14 shrink-0 rounded-[14px]" />
        <div className="min-w-0">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-tertiary">Voucher</p>
          <p className="truncate text-[15px] leading-tight">15% no primeiro pedido</p>
        </div>
      </div>
      <div className="relative mx-3 border-t border-divider" />
      <div className="p-3">
        <div className="flex items-center justify-between text-[11px] text-text-secondary">
          <span>Faltam 12 de 20</span><span>60% pegos</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-soft"><span className="block h-full w-[60%] rounded-full bg-[#2FBF8F]" /></div>
        <div className="mt-3 rounded-full bg-on-background py-2.5 text-center text-[12.5px] text-white">Pegar voucher</div>
      </div>
    </div>
  );
}

export function CardGift({ className = "" }: { className?: string }) {
  return (
    <div className={`relative w-full overflow-hidden rounded-[22px] p-4 text-white ${SOMBRA} ${className}`} style={{ background: "linear-gradient(135deg,#2E3A4A,#111318)" }}>
      <div aria-hidden className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#9DEBCB]/30 blur-2xl" />
      <p className="relative text-[10.5px] uppercase tracking-[0.14em] text-white/60">Gift card</p>
      <p className="relative mt-4 font-[family-name:var(--font-manrope)] text-[28px] leading-none tracking-[-0.02em]">R$ 50</p>
      <p className="relative mt-3 text-[11px] text-white/65">Válido por 90 dias</p>
    </div>
  );
}

export function CardChat({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full rounded-[24px] bg-surface-white p-3 text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <div className="flex items-center gap-2 pb-2.5">
        <OrbiOrb size={28} />
        <div className="leading-tight">
          <p className="text-[13px]">Orbi</p>
          <p className="flex items-center gap-1 text-[10.5px] text-text-tertiary"><i className="h-1.5 w-1.5 rounded-full bg-[#2FBF8F]" />online agora</p>
        </div>
      </div>
      <div className="space-y-2">
        <p className="ml-auto w-fit max-w-[80%] rounded-[16px] rounded-br-[6px] bg-on-background px-3 py-2 text-[12px] leading-snug text-white">Tem opção para criança?</p>
        <p className="w-fit max-w-[88%] rounded-[16px] rounded-bl-[6px] bg-surface-soft px-3 py-2 text-[12px] leading-snug">Tem sim! As almôndegas com couve são das mais pedidas. Quer ver?</p>
        <div className="flex items-center gap-2 rounded-[16px] bg-surface-soft p-1.5">
          <Img src={FOTO.almondegas} className="h-11 w-11 rounded-[12px]" />
          <div className="min-w-0 leading-tight"><p className="truncate text-[12px]">Almôndegas com couve</p><p className="text-[11px] text-text-tertiary">R$ 24,90</p></div>
        </div>
      </div>
    </div>
  );
}

export function CardNumeros({ className = "" }: { className?: string }) {
  const barras = [34, 52, 41, 66, 58, 88, 74];
  return (
    <div className={`w-full rounded-[24px] bg-surface-white p-4 text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-text-secondary">Números</p>
        <span className="rounded-full bg-surface-soft px-2.5 py-1 text-[10.5px] text-text-secondary">7 dias</span>
      </div>
      <div className="mt-2 flex items-end justify-between">
        <div>
          <p className="font-[family-name:var(--font-manrope)] text-[30px] leading-none tracking-[-0.03em]">1.284</p>
          <p className="mt-1 text-[11px] text-text-tertiary">visitas à sua página</p>
        </div>
        <span className="rounded-full bg-[#DDF7EC] px-2.5 py-1 text-[11px] text-[#0B7A55]">+38%</span>
      </div>
      <div className="mt-3 flex h-14 items-end gap-1.5" aria-hidden>
        {barras.map((h, k) => <span key={k} className="flex-1 rounded-[6px]" style={{ height: `${h}%`, background: k === 5 ? "#111318" : "#E4E5E1" }} />)}
      </div>
      <div className="mt-3 space-y-1.5 border-t border-divider pt-3 text-[12px]">
        <div className="flex justify-between"><span className="text-text-secondary">Cliques no WhatsApp</span><span>214</span></div>
        <div className="flex justify-between"><span className="text-text-secondary">Vouchers pegos</span><span>47</span></div>
      </div>
    </div>
  );
}

const FAS: [string, string][] = [["M", "#B9A6FF"], ["A", "#8FC4FF"], ["J", "#9DEBCB"], ["R", "#FFB3C7"], ["L", "#FFD58A"]];

export function CardFas({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full rounded-[24px] bg-surface-white p-4 text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-text-secondary">Radar de fãs</p>
        <span className="flex items-center gap-1 rounded-full bg-surface-soft px-2.5 py-1 text-[11px]"><span className="text-[#E8A317]">★</span> 4,9</span>
      </div>
      <p className="mt-2 font-[family-name:var(--font-manrope)] text-[30px] leading-none tracking-[-0.03em]">126 <span className="text-[13px] tracking-normal text-text-tertiary">fãs</span></p>
      <div className="mt-3 flex -space-x-2" aria-hidden>
        {FAS.map(([l, c]) => <span key={l} className="flex h-8 w-8 items-center justify-center rounded-full text-[12px] ring-2 ring-white" style={{ background: c }}>{l}</span>)}
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-soft text-[10.5px] text-text-secondary ring-2 ring-white">+121</span>
      </div>
      <p className="mt-3 rounded-[14px] bg-surface-soft px-3 py-2 text-[12px] leading-snug text-text-secondary">“Atendimento ótimo e entrega no horário.”</p>
    </div>
  );
}

export function CardApp({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full rounded-[26px] bg-surface-white p-4 text-center text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <p className="text-[11px] text-text-tertiary">Adicionar à tela de início</p>
      <div className="mx-auto mt-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-[18px] bg-gradient-to-br from-[#C9BBFF] via-[#A9D3FF] to-[#A6EFD2] ring-1 ring-black/[0.06]"><OrbiOrb size={44} /></div>
      <p className="mt-2 text-[14px]">Sua marca</p>
      <p className="text-[11px] text-text-tertiary">orbibox.app/suamarca</p>
      <div className="mt-3 rounded-full bg-on-background py-2.5 text-[12.5px] text-white">Adicionar</div>
    </div>
  );
}

/** Cena de cada função dentro do arco colorido das abas. */
export function CenaDaFuncao({ id }: { id: string }) {
  switch (id) {
    case "vitrine":
      return (
        <>
          <Flutua className="left-[7%] top-[9%] w-[56%]" giro={-4}><CardProduto foto={FOTO.moqueca} nome="Moqueca de peixe" detalhe="Com batata corada" preco="R$ 32,90" /></Flutua>
          <Flutua className="bottom-[12%] right-[2%] w-[52%]" giro={3} atraso={1.2}><CardProduto foto={FOTO.batata} nome="Batata gratinada" detalhe="Porção de 500 g" preco="R$ 28,00" /></Flutua>
        </>
      );
    case "orbi":
      return <Flutua className="left-[9%] top-[14%] w-[82%]" atraso={0.4}><CardChat /></Flutua>;
    case "voucher":
      return (
        <>
          <Flutua className="left-[10%] top-[10%] w-[72%]" giro={-2}><CardVoucher /></Flutua>
          <Flutua className="bottom-[9%] right-[8%] w-[46%]" giro={5} atraso={1.1}><CardGift /></Flutua>
        </>
      );
    case "numeros":
      return (
        <>
          <Flutua className="left-[10%] top-[14%] w-[78%]" atraso={0.3}><CardNumeros /></Flutua>
          <Flutua className="bottom-[8%] left-[6%]" giro={-3} atraso={1.4}><span className="flex items-center gap-2 rounded-full bg-surface-white px-3.5 py-2 text-[12px] text-on-background shadow-[0_14px_30px_-14px_rgba(17,19,24,0.45)]"><i className="h-2 w-2 rounded-full bg-[#2FBF8F]" />Voucher pego agora</span></Flutua>
        </>
      );
    case "app":
      return (
        <>
          <Flutua className="left-[22%] top-[18%] w-[56%]" atraso={0.2}><CardApp /></Flutua>
          <Flutua className="bottom-[10%] right-[6%]" giro={4} atraso={1.2}><span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-[17px] bg-gradient-to-br from-[#C9BBFF] via-[#A9D3FF] to-[#A6EFD2] shadow-[0_14px_30px_-14px_rgba(17,19,24,0.5)]"><OrbiOrb size={38} /></span></Flutua>
        </>
      );
    default:
      return (
        <>
          <Flutua className="left-[10%] top-[14%] w-[72%]" atraso={0.3}><CardFas /></Flutua>
          <Flutua className="bottom-[9%] right-[7%]" giro={3} atraso={1.2}><span className="flex items-center gap-2 rounded-full bg-surface-white px-3.5 py-2 text-[12px] text-on-background shadow-[0_14px_30px_-14px_rgba(17,19,24,0.45)]"><span className="text-[#E8A317]">★★★★★</span> nova avaliação</span></Flutua>
        </>
      );
  }
}

/** Cartões que flutuam ao redor do celular no hero. */
export function FlutuantesHero() {
  return (
    <>
      <Flutua className="-left-4 top-8 hidden w-[200px] lg:block xl:-left-24" giro={-3}><CardChat /></Flutua>
      <Flutua className="-right-3 top-[52%] hidden w-[190px] lg:block xl:-right-2" giro={3} atraso={1}><CardVoucher /></Flutua>
      <Flutua className="-left-2 bottom-6 hidden w-[170px] lg:block xl:-left-16" giro={2} atraso={2}><CardProduto foto={FOTO.rosti} nome="Rösti com bacon" detalhe="400 g" preco="R$ 36,00" /></Flutua>
    </>
  );
}
