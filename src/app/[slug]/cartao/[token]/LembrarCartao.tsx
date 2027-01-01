"use client";

import { useEffect } from "react";

/** Guarda neste aparelho o cartão aberto, para a tag Fidelidade da página da marca voltar direto a ele. */
export function LembrarCartao({ slug, token }: { slug: string; token: string }) {
  useEffect(() => {
    try { window.localStorage.setItem(`orbi_cartao_${slug}`, JSON.stringify(token)); } catch { /* sem armazenamento */ }
  }, [slug, token]);
  return null;
}
