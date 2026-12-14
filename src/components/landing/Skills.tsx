"use client";

import { useEffect, useState } from "react";
import { CenaDaFuncao } from "./Cenas";

type Skill = { id: string; nome: string; curto: string; texto: string; icone: string[] };

/** As funções do Orbibox, na mesma ordem em todas as seções. */
export const SKILLS: Skill[] = [
  { id: "catalogo", nome: "Catálogo", curto: "Bonito em qualquer celular", texto: "Seus produtos com foto, preço e página própria. Um catálogo bonito e fácil de atualizar.", icone: ["M4 4h7v7H4z", "M13 4h7v7h-7z", "M4 13h7v7H4z", "M13 13h7v7h-7z"] },
  { id: "orbi", nome: "Orbi", curto: "Atende por você", texto: "Responde dúvidas na hora, a qualquer hora, e guarda o contato de quem se interessou.", icone: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M8.5 12h.01M12 12h.01M15.5 12h.01"] },
  { id: "reservas", nome: "Reservas", curto: "Calendário de reservas", texto: "Seu cliente escolhe dia e horário e reserva sozinho. Você vê tudo em um calendário.", icone: ["M5 5h14v15H5z", "M5 10h14", "M9 3v4", "M15 3v4"] },
  { id: "voucher", nome: "Vouchers", curto: "Ofertas com limite", texto: "Crie ofertas com quantidade limitada. Seu cliente ganha um motivo para vir hoje.", icone: ["M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 0 0-6V6H3Z", "M14 6v12"] },
  { id: "rota", nome: "Rota rápida", curto: "Waze e Google Maps", texto: "Um toque e o cliente abre o caminho até você, no Waze ou no Google Maps.", icone: ["M12 21s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10Z", "M12 11.5h.01"] },
  { id: "gift", nome: "Gift card", curto: "Da sua marca", texto: "Venda vales-presente com o nome da sua marca. Quem ganha usa na hora.", icone: ["M4 9h16v4H4z", "M5 13h14v7H5z", "M12 9v11"] },
  { id: "numeros", nome: "Números", curto: "O que dá resultado", texto: "Veja quem visitou, clicou e pegou voucher. A Orbi sugere o que fazer a seguir.", icone: ["M5 20V11", "M12 20V5", "M19 20v-7"] },
  { id: "qr", nome: "QR de cadastro", curto: "Registro de cliente", texto: "O cliente aponta a câmera no QR e entra na sua base de contatos em segundos.", icone: ["M4 4h6v6H4z", "M14 4h6v6h-6z", "M4 14h6v6H4z", "M14 14h2v2h-2z", "M18 18h2v2h-2z"] },
  { id: "app", nome: "App", curto: "No celular do cliente", texto: "Seu ícone na tela inicial, abrindo em tela cheia. Sem precisar baixar nada.", icone: ["M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3Z", "M11 18h2"] },
  { id: "fidelidade", nome: "Cartão fidelidade", curto: "O cliente volta mais", texto: "Cada visita vale um carimbo, e no fim do cartão vem o prêmio.", icone: ["M3 7h18v10H3z", "M7 12h.01M11 12h.01M15 12h.01"] },
];

/** Cor de cada função: fundo suave quando parada, cor cheia quando ativa. */
const COR: Record<string, string> = {
  catalogo: "#3B82F6",
  orbi: "#8B5CF6",
  reservas: "#0EA5A4",
  voucher: "#E11D48",
  rota: "#F97316",
  gift: "#EC4899",
  numeros: "#16A34A",
  qr: "#475569",
  app: "#6366F1",
  fidelidade: "#D97706",
};

const VIDA_VEG = [
  "03-queijoveg-mucarela-de-castanha-de-caju-300g",
  "20-homus-tradicional-100g",
  "29-gregoveg-tradicional-150g",
  "16-requeveg-defumado-180g",
  "31-iogveg-coco-170g",
  "39-bebida-de-amendoas-700g",
  "44-veg-protein-cookies-cream-250g",
  "56-vida-coffee-cafe-240ml-sabor-original",
].map((n) => `/clientes/vidaveg/${n}.jpg`);

function Icone({ d, className = "" }: { d: string[]; className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {d.map((x) => <path key={x} d={x} />)}
    </svg>
  );
}


/** Avança sozinho a cada poucos segundos, pausa com o mouse/foco e não anima com "reduzir movimento". */
function useAutoplay(total: number, avancar: () => void, ms: number) {
  const [pausa, setPausa] = useState(false);
  useEffect(() => {
    if (pausa || total < 2) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(avancar, ms);
    return () => clearInterval(t);
  }, [pausa, total, avancar, ms]);
  return { onMouseEnter: () => setPausa(true), onMouseLeave: () => setPausa(false), onFocus: () => setPausa(true), onBlur: () => setPausa(false) };
}

/** Abas com as funções e um cartão em arco que muda de cena, como nas referências. */
export function SkillsAbas() {
  const [i, setI] = useState(0);
  const s = SKILLS[i];
  const ir = (n: number) => setI((n + SKILLS.length) % SKILLS.length);
  const pausar = useAutoplay(SKILLS.length, () => setI((x) => (x + 1) % SKILLS.length), 6000);
  return (
    <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]" {...pausar}>
      <div className="relative p-4 sm:p-6">
        <div key={s.id} className="lp-fade relative mx-auto block aspect-[4/5] w-full max-w-[420px] rounded-[999px] ring-1 ring-black/[0.1] sm:aspect-[5/6]">
          <CenaDaFuncao id={s.id} />
        </div>
        <p className="mt-4 text-center text-[13px] text-on-background/60">orbibox.app/suamarca</p>
      </div>

      <div className="flex flex-col justify-between gap-8 rounded-[32px] bg-surface-white p-5 ring-1 ring-black/[0.05] sm:p-8">
        <div role="tablist" aria-label="Funções do Orbibox" className="flex flex-wrap gap-2">
          {SKILLS.map((k, n) => (
            <button
              key={k.id}
              role="tab"
              aria-selected={n === i}
              onClick={() => setI(n)}
              style={n === i ? { backgroundColor: COR[k.id], color: "#fff" } : { backgroundColor: `${COR[k.id]}1F`, color: COR[k.id] }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-colors duration-200 hover:brightness-95 motion-reduce:transition-none"
            >
              {k.nome}
              <Icone d={k.icone} className="h-4 w-4" />
            </button>
          ))}
        </div>

        <div key={s.id} className="lp-fade text-center lg:px-6">
          <p className="text-[15px] text-text-tertiary">/{s.nome.toLowerCase()}</p>
          <h3 className="mx-auto mt-2 max-w-[420px] font-[family-name:var(--font-manrope)] text-[26px] font-normal leading-[1.15] tracking-[-0.02em] sm:text-[32px]">{s.texto}</h3>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5" aria-hidden>
            {SKILLS.map((k, n) => <span key={k.id} className={`h-2 rounded-full transition-all duration-300 motion-reduce:transition-none ${n === i ? "w-6 bg-on-background" : "w-2 bg-black/15"}`} />)}
          </div>
          <div className="flex gap-2">
            <button onClick={() => ir(i - 1)} aria-label="Anterior" className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-soft text-on-background active:scale-95">←</button>
            <button onClick={() => ir(i + 1)} aria-label="Próxima" className="flex h-11 w-11 items-center justify-center rounded-full bg-on-background text-white active:scale-95">→</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Celular no centro de um círculo, com as funções ao redor. */
export function SkillsOrbita() {
  const [i, setI] = useState(0);
  const s = SKILLS[i];
  const meio = Math.ceil(SKILLS.length / 2);
  const esq = SKILLS.slice(0, meio);
  const dir = SKILLS.slice(meio);
  // A bolinha pula de um lado pro outro: esquerda, direita, esquerda, direita...
  const ordem = Array.from({ length: meio }, (_, k) => [k, meio + k]).flat().filter((n) => n < SKILLS.length);
  const pausar = useAutoplay(SKILLS.length, () => setI((x) => ordem[(ordem.indexOf(x) + 1) % ordem.length]), 1200);
  const Item = ({ k, lado }: { k: Skill; lado: "e" | "d" }) => {
    const n = SKILLS.indexOf(k);
    const ativo = n === i;
    return (
      <button
        onMouseEnter={() => setI(n)}
        onFocus={() => setI(n)}
        onClick={() => setI(n)}
        className={`flex min-h-[44px] items-center gap-3 text-left transition-opacity duration-200 motion-reduce:transition-none ${lado === "e" ? "lg:flex-row-reverse lg:text-right" : ""} ${ativo ? "opacity-100" : "opacity-80 hover:opacity-100"}`}
      >
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-on-background/40 ${ativo ? "lp-pinga bg-[#E5252A] ring-[#E5252A]" : "bg-transparent"}`} aria-hidden />
        <span className={`${ativo ? `lp-cresce ${lado === "e" ? "origin-right" : "origin-left"}` : ""}`}>
          <span className="block text-[17px] text-on-background">{k.nome}</span>
          <span className="block text-[13px] text-text-secondary">{k.curto}</span>
        </span>
      </button>
    );
  };
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr]" {...pausar}>
      <div className="order-2 grid grid-cols-2 gap-x-4 gap-y-3 lg:order-1 lg:flex lg:h-[560px] lg:flex-col lg:items-end lg:justify-between lg:py-10">
        {esq.map((k) => <Item key={k.id} k={k} lado="e" />)}
      </div>

      <div className="order-1 mx-auto lg:order-2">
        <div className="relative flex h-[340px] w-[340px] items-center justify-center rounded-full ring-1 ring-black/15 sm:h-[560px] sm:w-[560px]">
          <div className="relative flex h-[304px] w-[152px] flex-col items-center rounded-[28px] bg-on-background p-1.5 shadow-[0_30px_60px_-30px_rgba(17,19,24,0.7)] sm:h-[480px] sm:w-[242px] sm:rounded-[40px]">
            <div className="relative h-full w-full overflow-hidden rounded-[23px] bg-[#EEF1EA] sm:rounded-[28px]">
              <div className="absolute inset-x-0 top-0 z-10 bg-[#EEF1EA] px-3 pb-2 pt-5 text-center">
                <p className="text-[11px] uppercase tracking-[0.16em] text-on-background/70">Vida Veg</p>
                <p className="mt-0.5 text-[9px] leading-tight text-on-background/55">Alimentos 100% vegetais</p>
              </div>
              <div className="lp-feed grid grid-cols-2 gap-1.5 px-2 pt-[52px]" aria-hidden>
                {[...VIDA_VEG, ...VIDA_VEG].map((f, k) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={k} src={f} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-[12px] object-cover" />
                ))}
              </div>
              <div key={s.id} className="lp-fade absolute inset-x-2 bottom-2 z-10 rounded-full bg-surface-white px-3 py-2 text-center shadow-[0_10px_24px_-12px_rgba(17,19,24,0.5)]">
                <p className="text-[11px] leading-tight text-on-background">{s.nome}</p>
                <p className="text-[9px] leading-tight text-on-background/60">{s.curto}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="order-3 grid grid-cols-2 gap-x-4 gap-y-3 lg:flex lg:h-[560px] lg:flex-col lg:justify-between lg:py-10">
        {dir.map((k) => <Item key={k.id} k={k} lado="d" />)}
      </div>
    </div>
  );
}
