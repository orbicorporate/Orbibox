import type { CSSProperties, ReactNode } from "react";
import { OrbiOrb } from "@/components/orbi/OrbiOrb";

/**
 * Cartões flutuantes que reproduzem telas do app, com fotos reais de clientes.
 * Sempre sólidos (não translúcidos), sem negrito, cantos bem arredondados.
 */
const FOTO = {
  homus: "/clientes/vidaveg/20-homus-tradicional-100g.jpg",
  queijo: "/clientes/vidaveg/03-queijoveg-mucarela-de-castanha-de-caju-300g.jpg",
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
        <Img src={FOTO.brigadeiro} className="h-14 w-14 shrink-0 rounded-[14px]" />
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

export function CardReserva({ className = "" }: { className?: string }) {
  const dias: [string, number][] = [["D", 14], ["S", 15], ["T", 16], ["Q", 17], ["Q", 18], ["S", 19], ["S", 20]];
  return (
    <div className={`w-full rounded-[24px] bg-surface-white p-4 text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-text-secondary">Reservar mesa</p>
        <span className="rounded-full bg-surface-soft px-2.5 py-1 text-[11px]">2 pessoas</span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center" aria-hidden>
        {dias.map(([l, n]) => (
          <div key={n} className={`rounded-[12px] py-1.5 ${n === 18 ? "bg-on-background text-white" : "bg-surface-soft"}`}>
            <p className={`text-[9.5px] ${n === 18 ? "text-white/70" : "text-text-tertiary"}`}>{l}</p>
            <p className="text-[13px]">{n}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2" aria-hidden>
        {["19:00", "19:30", "20:00"].map((h) => <span key={h} className={`flex-1 rounded-full py-2 text-center text-[12px] ${h === "19:30" ? "ring-1 ring-on-background" : "bg-surface-soft text-text-secondary"}`}>{h}</span>)}
      </div>
      <div className="mt-3 rounded-full bg-on-background py-2.5 text-center text-[12.5px] text-white">Confirmar reserva</div>
    </div>
  );
}

export function CardRota({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full rounded-[24px] bg-surface-white p-3 text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <div className="relative h-24 overflow-hidden rounded-[16px] bg-surface-soft" aria-hidden>
        <svg viewBox="0 0 200 96" className="absolute inset-0 h-full w-full" fill="none">
          <path d="M-5 70 C40 70 50 30 95 36 S150 70 205 24" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
          <path d="M-5 70 C40 70 50 30 95 36 S150 70 205 24" stroke="#1C7ED6" strokeWidth="3" strokeLinecap="round" />
          <circle cx="14" cy="70" r="5" fill="#111318" />
        </svg>
        <span className="absolute right-6 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E5383B] text-[12px] text-white">●</span>
      </div>
      <div className="flex items-center justify-between px-1 pt-3">
        <p className="text-[13px]">Como chegar</p>
        <span className="text-[11px] text-text-tertiary">8 min de carro</span>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2 text-center text-[12px]" aria-hidden>
        <span className="rounded-full bg-[#33CCFF]/25 py-2.5">Waze</span>
        <span className="rounded-full bg-on-background py-2.5 text-white">Google Maps</span>
      </div>
    </div>
  );
}

const QR_BITS = "10110100110101011001101101001011010011101001011011010010110101001101";
export function CardQR({ className = "" }: { className?: string }) {
  const n = 11;
  const dentroFinder = (x: number, y: number) => (x < 4 && y < 4) || (x > n - 5 && y < 4) || (x < 4 && y > n - 5);
  const celulas: [number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!dentroFinder(x, y) && QR_BITS[(y * n + x) % QR_BITS.length] === "1") celulas.push([x, y]);
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="3.6" height="3.6" rx="0.7" fill="#111318" />
      <rect x={x + 0.7} y={y + 0.7} width="2.2" height="2.2" rx="0.4" fill="#FFFFFF" />
      <rect x={x + 1.2} y={y + 1.2} width="1.2" height="1.2" rx="0.3" fill="#111318" />
    </g>
  );
  return (
    <div className={`w-full rounded-[24px] bg-surface-white p-4 text-center text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <p className="text-[12px] text-text-secondary">Cadastro de cliente</p>
      <svg viewBox={`-0.5 -0.5 ${n + 1} ${n + 1}`} className="mx-auto mt-3 w-[62%]" aria-hidden>
        {celulas.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="0.88" height="0.88" rx="0.2" fill="#111318" />)}
        {finder(0, 0)}{finder(n - 3.6, 0)}{finder(0, n - 3.6)}
      </svg>
      <p className="mt-3 text-[12px] text-text-secondary">Aponte a câmera e entre na lista</p>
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
        <p className="ml-auto w-fit max-w-[80%] rounded-[16px] rounded-br-[6px] bg-on-background px-3 py-2 text-[12px] leading-snug text-white">Tem opção vegana?</p>
        <p className="w-fit max-w-[88%] rounded-[16px] rounded-bl-[6px] bg-surface-soft px-3 py-2 text-[12px] leading-snug">Tem sim! O queijoveg de castanha é dos mais pedidos. Quer ver?</p>
        <div className="flex items-center gap-2 rounded-[16px] bg-surface-soft p-1.5">
          <Img src={FOTO.queijo} className="h-11 w-11 rounded-[12px]" />
          <div className="min-w-0 leading-tight"><p className="truncate text-[12px]">Queijoveg muçarela</p><p className="text-[11px] text-text-tertiary">R$ 39,90</p></div>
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

export function CardFidelidade({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full rounded-[24px] bg-surface-white p-4 text-on-background ring-1 ring-black/[0.05] ${SOMBRA} ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-text-secondary">Cartão fidelidade</p>
        <span className="rounded-full bg-surface-soft px-2.5 py-1 text-[11px]">6 de 10</span>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2" aria-hidden>
        {Array.from({ length: 10 }, (_, k) => (
          <span key={k} className={`flex aspect-square items-center justify-center rounded-full text-[12px] ${k < 6 ? "bg-on-background text-white" : "bg-surface-soft text-text-tertiary ring-1 ring-black/[0.06]"}`}>{k < 6 ? "✓" : k === 9 ? "★" : ""}</span>
        ))}
      </div>
      <p className="mt-3 rounded-[14px] bg-surface-soft px-3 py-2 text-[12px] leading-snug text-text-secondary">Faltam 4 visitas para o seu prêmio.</p>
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

/** Cena de cada função dentro do arco das abas. */
export function CenaDaFuncao({ id }: { id: string }) {
  switch (id) {
    case "catalogo":
      return (
        <>
          <Flutua className="left-[7%] top-[9%] w-[56%]" giro={-4}><CardProduto foto={FOTO.homus} nome="Homus tradicional" detalhe="Pote de 100 g" preco="R$ 18,90" /></Flutua>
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
    case "reservas":
      return <Flutua className="left-[9%] top-[16%] w-[82%]" giro={-2} atraso={0.3}><CardReserva /></Flutua>;
    case "rota":
      return <Flutua className="left-[10%] top-[16%] w-[80%]" giro={2} atraso={0.3}><CardRota /></Flutua>;
    case "gift":
      return (
        <>
          <Flutua className="left-[12%] top-[14%] w-[76%]" giro={-4}><CardGift /></Flutua>
          <Flutua className="bottom-[12%] right-[8%]" giro={3} atraso={1.2}><span className="flex items-center gap-2 rounded-full bg-surface-white px-3.5 py-2 text-[12px] text-on-background shadow-[0_14px_30px_-14px_rgba(17,19,24,0.45)]"><i className="h-2 w-2 rounded-full bg-[#2FBF8F]" />Presente enviado</span></Flutua>
        </>
      );
    case "qr":
      return <Flutua className="left-[19%] top-[12%] w-[62%]" giro={2} atraso={0.3}><CardQR /></Flutua>;
    default:
      return (
        <>
          <Flutua className="left-[10%] top-[14%] w-[72%]" atraso={0.3}><CardFidelidade /></Flutua>
          <Flutua className="bottom-[8%] right-[6%] w-[50%]" giro={4} atraso={1.2}><CardGift /></Flutua>
        </>
      );
  }
}

/** Cartões do app que flutuam sobre a foto do herói (telas grandes). */
export function FlutuantesHero() {
  return (
    <>
      <Flutua className="left-8 top-[34%] hidden w-[210px] xl:block 2xl:left-16" giro={-3}><CardChat /></Flutua>
      <Flutua className="right-8 top-[30%] hidden w-[210px] xl:block 2xl:right-16" giro={3} atraso={1}><CardVoucher /></Flutua>
      <Flutua className="bottom-24 right-[22%] hidden w-[190px] 2xl:block" giro={-2} atraso={2}><CardNumeros /></Flutua>
    </>
  );
}
