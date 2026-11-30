"use client";

import { OrbiParticleSphere } from "./OrbiParticleSphere";
import { LogoSolto, OrbiAvatar, escalaDoAvatar, lerEsfera, lerSemFundo } from "./OrbiAvatar";

/**
 * Indicador de espera da Orbi na página pública: a logo do cliente, do jeito que
 * aparece na foto de perfil (com ou sem disco, mesma escala), pequena e dançando.
 * Sem logo cadastrada, cai na esfera de partículas de sempre.
 */
export function EsperaAvatar({
  logoUrl,
  heroAvatar,
  size = 40,
  orbiColors,
  className = "",
}: {
  logoUrl: string | null;
  heroAvatar: string | null;
  size?: number;
  orbiColors?: string[] | null;
  className?: string;
}) {
  if (!logoUrl) {
    return <OrbiParticleSphere size={size} colors={orbiColors ?? undefined} className={`rounded-full ${className}`} />;
  }
  const solto = lerSemFundo(heroAvatar);
  return (
    <span className={`orbi-danca inline-block shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label="Carregando">
      {solto ? (
        <LogoSolto
          src={logoUrl}
          anim={false}
          className="drop-shadow-[0_3px_7px_rgba(17,19,24,0.18)]"
          style={{ width: (size * solto.escala) / 100, height: (size * solto.escala) / 100 }}
        />
      ) : (
        <OrbiAvatar logoUrl={logoUrl} size={size} color={orbiColors?.[0]} esfera={lerEsfera(heroAvatar)?.tom} escala={escalaDoAvatar(heroAvatar)} />
      )}
    </span>
  );
}
