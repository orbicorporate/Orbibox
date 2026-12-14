"use client";

import { useEffect, useRef, useState } from "react";

const BASE = "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b";

/** Números reais do Orbibox da Jardineira Grill, de 6 de outubro a 14 de dezembro de 2026. */
const NUMEROS = [
  { n: 6460, rotulo: "visitas na página" },
  { n: 9201, rotulo: "cliques no total" },
  { n: 675, rotulo: "toques em Reservar", check: true },
  { n: 419, rotulo: "conversas com a Orbi" },
];

const RANKING = [
  { titulo: "Rodízio", cliques: 4391, foto: `${BASE}/1791454523691-dhp6d5.jpg` },
  { titulo: "Pacotes", cliques: 595, foto: `${BASE}/1791512492146-bz56su.jpg` },
  { titulo: "Buffet", cliques: 560, foto: `${BASE}/1791454557676-rk8pst.jpg` },
  { titulo: "Ceia de Natal", cliques: 427, foto: `${BASE}/1792547318424-72b5dx.jpg` },
  { titulo: "Ano Novo", cliques: 374, foto: `${BASE}/1792674357099-8yh1c7.jpg` },
];

const OUTROS = [
  { n: 88, sufixo: "%", rotulo: "acessam pelo celular" },
  { n: 69, sufixo: "%", rotulo: "chegam do Instagram" },
  { n: 554, rotulo: "chamadas no WhatsApp" },
];

const fmt = (n: number) => n.toLocaleString("pt-BR");

export function CaseJardineira() {
  const max = RANKING[0].cliques;
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0); // progresso 0 a 1 da contagem
  const [ativo, setAtivo] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setAtivo(true);
        if (reduzir) {
          setP(1);
          return;
        }
        const ini = performance.now() + 250;
        const dur = 1600;
        const tick = (t: number) => {
          const x = Math.min(1, Math.max(0, (t - ini) / dur));
          setP(1 - Math.pow(1 - x, 3));
          if (x < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const entra = (i: number) => ({
    transitionDelay: `${i * 90}ms`,
  });
  const cls = (base: string) =>
    `${base} transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${ativo ? "translate-y-0 scale-100 opacity-100" : "translate-y-5 scale-[0.97] opacity-0"}`;

  return (
    <div ref={ref} className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          {NUMEROS.map((n, i) => (
            <div key={n.rotulo} style={entra(i)} className={cls("relative rounded-[24px] bg-white p-5 ring-1 ring-black/[0.05] sm:p-6")}>
              {n.check && (
                <span aria-hidden className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center sm:right-5 sm:top-5">
                  <span className={`absolute inset-0 rounded-full bg-[#22A559]/30 ${p >= 1 ? "animate-[caseRing_1.2s_ease-out_1] motion-reduce:animate-none" : "opacity-0"}`} />
                  <span className={`relative flex h-9 w-9 items-center justify-center rounded-full bg-[#22A559] transition-transform duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none ${p >= 1 ? "scale-100" : "scale-0"}`}>
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={1} strokeDashoffset={p >= 1 ? 0 : 1} style={{ transition: "stroke-dashoffset 450ms ease-out 250ms" }} className="motion-reduce:!transition-none" />
                    </svg>
                  </span>
                </span>
              )}
              <p className="font-[family-name:var(--font-manrope)] text-[40px] font-normal leading-none tracking-[-0.045em] tabular-nums sm:text-[52px]">{fmt(Math.round(n.n * p))}</p>
              <p className="mt-3 text-[14px] text-text-secondary">{n.rotulo}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {OUTROS.map((o, i) => (
            <span key={o.rotulo} style={entra(i + 4)} className={cls("rounded-full bg-white px-4 py-2 text-[13px] ring-1 ring-black/[0.05]")}>
              <span className="tabular-nums">{fmt(Math.round(o.n * p))}{o.sufixo ?? ""}</span> <span className="text-text-secondary">{o.rotulo}</span>
            </span>
          ))}
        </div>
      </div>

      <div style={entra(2)} className={cls("rounded-[28px] bg-white p-5 ring-1 ring-black/[0.05] sm:p-7")}>
        <p className="text-[14px] text-text-secondary">O que mais chama a atenção</p>
        <ol className="mt-5 space-y-4">
          {RANKING.map((r, i) => (
            <li key={r.titulo} style={{ transitionDelay: `${400 + i * 120}ms` }} className={`flex items-center gap-3 transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none sm:gap-4 ${ativo ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"}`}>
              <span className="w-4 shrink-0 text-[13px] text-text-secondary">{i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.foto} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-[14px] bg-surface-soft object-cover sm:h-14 sm:w-14" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15px]">{r.titulo}</span>
                  <span className="shrink-0 text-[13px] tabular-nums text-text-secondary">{fmt(Math.round(r.cliques * p))} cliques</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-soft">
                  <div className="h-full rounded-full bg-on-background" style={{ width: `${Math.max(6, (r.cliques / max) * 100) * p}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
