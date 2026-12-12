"use client";

/** Cartão preto com a chave de liga e desliga. O verde só aparece quando está ligado. */
export function Chave({ ligado, onClick, rotulo, dica }: { ligado: boolean; onClick: () => void; rotulo: string; dica: string }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} onClick={onClick} className="flex w-full items-center justify-between gap-4 rounded-[28px] bg-[#111318] p-5 text-left text-white">
      <span className="min-w-0">
        <span className="block font-[family-name:var(--font-manrope)] text-[20px] font-medium leading-tight">{rotulo}</span>
        <span className="mt-1 block text-[13px] leading-snug text-white/70">{dica}</span>
      </span>
      <span className="flex shrink-0 flex-col items-center gap-1.5">
        <span className={`relative h-8 w-14 rounded-full transition-colors ${ligado ? "bg-[#22C55E]" : "bg-white/25"}`}>
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${ligado ? "left-[28px]" : "left-1"}`} />
        </span>
        <span className={`text-[11px] font-medium uppercase tracking-wide ${ligado ? "text-[#22C55E]" : "text-white/60"}`}>{ligado ? "Ligado" : "Desligado"}</span>
      </span>
    </button>
  );
}

/** Rótulo de seção: texto cinza com um ponto de cor. */
export function Etiqueta({ children, ponto = "bg-[#22C55E]" }: { children: React.ReactNode; ponto?: string }) {
  return (
    <span className="mt-3 flex items-center gap-2 px-1 text-[12.5px] font-medium uppercase tracking-wide text-text-secondary">
      <span className={`h-2 w-2 rounded-full ${ponto}`} />{children}
    </span>
  );
}
