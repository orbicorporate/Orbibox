"use client";

import { useEffect, useState } from "react";
import { OrbiOrb } from "@/components/orbi/OrbiOrb";
import { CenaDaFuncao } from "./Cenas";

type Skill = { id: string; nome: string; curto: string; texto: string; icone: string[] };

/** As funções do Orbibox, na mesma ordem em todas as seções. */
export const SKILLS: Skill[] = [
  { id: "vitrine", nome: "Vitrine", curto: "Seus produtos e serviços", texto: "Cada item com foto, preço e página própria. Fácil de atualizar e bonito em qualquer celular.", icone: ["M4 4h7v7H4z", "M13 4h7v7h-7z", "M4 13h7v7H4z", "M13 13h7v7h-7z"] },
  { id: "orbi", nome: "Orbi", curto: "Atende por você", texto: "Responde dúvidas na hora, a qualquer hora, e guarda o contato de quem se interessou.", icone: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M8.5 12h.01M12 12h.01M15.5 12h.01"] },
  { id: "voucher", nome: "Vouchers", curto: "E gift cards", texto: "Crie ofertas com quantidade limitada e vales-presente. Seu cliente ganha um motivo para vir hoje.", icone: ["M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 0 0-6V6H3Z", "M14 6v12"] },
  { id: "numeros", nome: "Números", curto: "O que dá resultado", texto: "Veja quem visitou, clicou e pegou voucher. A Orbi sugere o que fazer a seguir.", icone: ["M5 20V11", "M12 20V5", "M19 20v-7"] },
  { id: "app", nome: "App", curto: "No celular do cliente", texto: "Seu ícone na tela inicial, abrindo em tela cheia. Sem precisar baixar nada.", icone: ["M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3Z", "M11 18h2"] },
  { id: "radar", nome: "Radar de fãs", curto: "Quem gosta da sua marca", texto: "Veja quem virou fã e chame essas pessoas de volta com uma novidade.", icone: ["M12 21s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.4-7 10-7 10Z"] },
];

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
      <div className="relative overflow-hidden rounded-[32px] p-4 text-white sm:p-6" style={{ background: "linear-gradient(165deg,#B7C4CE 0%,#D7DEE3 100%)" }}>
        <div key={s.id} className="lp-fade relative mx-auto block aspect-[4/5] w-full max-w-[420px] rounded-[999px] bg-white/10 ring-1 ring-white/70 sm:aspect-[5/6]">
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
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-colors duration-200 motion-reduce:transition-none ${n === i ? "bg-on-background text-white" : "bg-surface-soft text-text-secondary hover:text-on-background"}`}
            >
              {k.nome}
              <Icone d={k.icone} className="h-4 w-4" />
            </button>
          ))}
        </div>

        <div key={s.id} className="lp-fade text-center lg:px-6">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-soft text-on-background"><Icone d={s.icone} className="h-6 w-6" /></span>
          <p className="mt-5 text-[15px] text-text-tertiary">/{s.nome.toLowerCase()}</p>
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
  const esq = SKILLS.slice(0, 3);
  const dir = SKILLS.slice(3);
  const pausar = useAutoplay(SKILLS.length, () => setI((x) => (x + 1) % SKILLS.length), 3500);
  const Item = ({ k, lado }: { k: Skill; lado: "e" | "d" }) => {
    const n = SKILLS.indexOf(k);
    const ativo = n === i;
    return (
      <button
        onMouseEnter={() => setI(n)}
        onFocus={() => setI(n)}
        onClick={() => setI(n)}
        className={`flex min-h-[44px] items-center gap-3 text-left transition-opacity duration-200 motion-reduce:transition-none ${lado === "e" ? "lg:flex-row-reverse lg:text-right" : ""} ${ativo ? "opacity-100" : "opacity-50 hover:opacity-80"}`}
      >
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-on-background/40 transition-colors duration-200 motion-reduce:transition-none ${ativo ? "bg-on-background" : "bg-transparent"}`} aria-hidden />
        <span>
          <span className="block text-[17px] text-on-background">{k.nome}</span>
          <span className="block text-[13px] text-text-secondary">{k.curto}</span>
        </span>
      </button>
    );
  };
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr]" {...pausar}>
      <div className="order-2 grid grid-cols-2 gap-x-4 gap-y-3 lg:order-1 lg:flex lg:h-[420px] lg:flex-col lg:items-end lg:justify-between lg:py-10">
        {esq.map((k) => <Item key={k.id} k={k} lado="e" />)}
      </div>

      <div className="order-1 mx-auto lg:order-2">
        <div className="relative flex h-[320px] w-[320px] items-center justify-center rounded-full ring-1 ring-black/15 sm:h-[420px] sm:w-[420px]">
          <div className="relative flex h-[280px] w-[142px] flex-col items-center rounded-[28px] bg-on-background p-1.5 shadow-[0_30px_60px_-30px_rgba(17,19,24,0.7)] sm:h-[360px] sm:w-[182px] sm:rounded-[34px]">
            <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[23px] bg-gradient-to-br from-[#C9BBFF] via-[#A9D3FF] to-[#A6EFD2] px-4 text-center sm:rounded-[28px]">
              <OrbiOrb size={56} />
              <div key={s.id} className="lp-fade mt-4">
                <p className="text-[18px] leading-tight text-on-background">{s.nome}</p>
                <p className="mt-1 text-[12px] leading-snug text-on-background/70">{s.curto}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="order-3 grid grid-cols-2 gap-x-4 gap-y-3 lg:flex lg:h-[420px] lg:flex-col lg:justify-between lg:py-10">
        {dir.map((k) => <Item key={k.id} k={k} lado="d" />)}
      </div>
    </div>
  );
}
