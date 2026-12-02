"use client";

import { useEffect, useState } from "react";
import { bordaOpaca, fundoDosPixels } from "@/lib/logoFundo";

type Lido = { cor: string | null; cheia: boolean };
const cache = new Map<string, Lido>();

/**
 * Cor de fundo do logo (#rrggbb) ou null se ele não tem fundo próprio. Primeiro lê pelo
 * navegador; se a imagem não deixar (CORS), pergunta ao servidor. Guarda o resultado para
 * não refazer a conta a cada bolinha.
 */
export function useLogoLido(src: string | null | undefined): Lido {
  const [lido, setLido] = useState<{ src: string; v: Lido } | null>(null);
  useEffect(() => {
    if (!src || cache.has(src)) return;
    let vivo = true;
    const fim = (v: Lido) => { cache.set(src, v); if (vivo) setLido({ src, v }); };
    const viaServidor = () =>
      fetch(`/api/logo-fundo?u=${encodeURIComponent(src)}`)
        .then((r) => r.json())
        .then((j: { cor?: string | null }) => fim({ cor: j.cor ?? null, cheia: false }))
        .catch(() => fim({ cor: null, cheia: false }));
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      try {
        const n = 48;
        const c = document.createElement("canvas");
        c.width = n; c.height = n;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g) return void viaServidor();
        g.drawImage(im, 0, 0, n, n);
        const d = g.getImageData(0, 0, n, n).data;
        fim({ cor: fundoDosPixels(d, n, n), cheia: bordaOpaca(d, n, n) });
      } catch {
        void viaServidor();
      }
    };
    im.onerror = () => void viaServidor();
    im.src = src;
    return () => { vivo = false; };
  }, [src]);
  if (!src) return { cor: null, cheia: false };
  if (cache.has(src)) return cache.get(src)!;
  return lido?.src === src ? lido.v : { cor: null, cheia: false };
}

export function useFundoLogo(src: string | null | undefined): string | null {
  return useLogoLido(src).cor;
}

/**
 * Logo dentro de um círculo. Se o logo é um quadrado com cor de fundo, o círculo todo é
 * pintado com essa cor (o quadrado some, sem cortar o desenho do logo).
 * Sem fundo próprio (logo transparente), mantém o branco com uma margem.
 * Quem usa dá o tamanho e o formato por className (ex.: "h-9 w-9").
 */
export function LogoRedonda({ src, className = "", margem = "p-1" }: { src: string; className?: string; margem?: string }) {
  const { cor: fundo, cheia } = useLogoLido(src);
  // Quadrado cheio (degradê ou foto, sem transparência): preenche o círculo todo.
  const preenche = !fundo && cheia;
  return (
    <span className={`relative block flex-none overflow-hidden rounded-full ring-1 ring-divider ${className}`} style={{ backgroundColor: fundo ?? "#FFFFFF" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} className={preenche ? "h-full w-full object-cover" : `h-full w-full object-contain ${fundo ? "p-[8%]" : margem}`} />
    </span>
  );
}
