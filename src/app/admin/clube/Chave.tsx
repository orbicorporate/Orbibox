"use client";

/** Cartão de cor sólida com a chave de liga e desliga. Cada módulo tem a sua cor. */
export function Chave({ ligado, onClick, rotulo, dica, fundo, texto }: {
  ligado: boolean; onClick: () => void; rotulo: string; dica: string; fundo: string; texto: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={ligado} onClick={onClick} className={`flex w-full items-center justify-between gap-4 rounded-[28px] p-5 text-left text-white ${fundo}`}>
      <span className="min-w-0">
        <span className="block font-[family-name:var(--font-manrope)] text-[20px] font-medium leading-tight">{rotulo}</span>
        <span className="mt-1 block text-[13px] leading-snug text-white/90">{dica}</span>
      </span>
      <span className="flex shrink-0 flex-col items-center gap-1.5">
        <span className={`relative h-8 w-14 rounded-full transition-colors ${ligado ? "bg-white" : "bg-black/30"}`}>
          <span className={`absolute top-1 h-6 w-6 rounded-full transition-all ${ligado ? `left-[28px] ${texto}` : "left-1 bg-white"}`} />
        </span>
        <span className="text-[11px] font-medium uppercase tracking-wide text-white/90">{ligado ? "Ligado" : "Desligado"}</span>
      </span>
    </button>
  );
}

/** Rótulo de seção em pílula de cor sólida. */
export function Etiqueta({ children, fundo }: { children: React.ReactNode; fundo: string }) {
  return <span className={`mt-3 inline-flex self-start rounded-full px-4 py-1.5 text-[12.5px] font-medium text-white ${fundo}`}>{children}</span>;
}
