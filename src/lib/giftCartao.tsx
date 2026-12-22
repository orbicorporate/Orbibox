import { ImageResponse } from "next/og";
import { giftTheme } from "@/lib/giftThemes";

export type GiftCartaoDados = {
  value_cents: number;
  from_name: string | null;
  to_name: string | null;
  message: string | null;
  business_name: string;
  code: string;
  art_theme: string | null;
};

/**
 * O cartão do gift desenhado igual ao da tela (GiftArt): mesma proporção 1,6 por 1,
 * cantos arredondados, vidro fosco na cor escolhida à esquerda, foto nítida à
 * direita e o código numa pílula no canto. Tudo medido a partir do cartão de
 * 350 px de largura da tela, então as fontes mantêm a mesma proporção.
 * Os cantos saem transparentes (PNG), pra caber em qualquer folha.
 * `foto` já vem como data URI (dentro do SVG a imagem precisa estar embutida).
 */
export function renderGiftCartao(g: GiftCartaoDados, foto: string | null, largura = 1600) {
  const W = largura;
  const H = Math.round(W / 1.6);
  const s = W / 350;
  const t = giftTheme(g.art_theme);
  const valor = (g.value_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  const codigo = g.code.replace(/^GIFT-/i, "");
  const pw = W * 0.66; // painel de vidro
  const fx = W * 0.42; // início da foto nítida (58% da largura)
  const fw = W * 0.58;
  const raio = 22 * s;

  const tinta = (id: string, x2: number, y2: number) => (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      <stop offset="0" stopColor={t.from} />
      <stop offset=".55" stopColor={t.via} />
      <stop offset="1" stopColor={t.to} />
    </linearGradient>
  );

  const svg = (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <defs>
        {tinta("tema", 1, 1)}
        <radialGradient id="brilho" gradientUnits="userSpaceOnUse" gradientTransform={`translate(${W * 0.12} 0) scale(${W * 1.2} ${H * 0.9})`} cx="0" cy="0" r="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".42" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vinco" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".18" />
          <stop offset=".3" stopColor="#000" stopOpacity="0" />
          <stop offset=".68" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <radialGradient id="reflexo" gradientUnits="userSpaceOnUse" gradientTransform={`translate(${pw * 0.18} ${-H * 0.1}) scale(${pw * 1.2} ${H * 0.7})`} cx="0" cy="0" r="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
          <stop offset=".38" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".62" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vertical" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".08" />
          <stop offset=".4" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".12" />
        </linearGradient>
        <linearGradient id="sombra" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".12" />
          <stop offset=".4" stopColor="#000" stopOpacity=".02" />
          <stop offset="1" stopColor="#000" stopOpacity=".42" />
        </linearGradient>
        <linearGradient id="fio" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".42" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".2" />
          <stop offset="1" stopColor="#fff" stopOpacity=".38" />
        </linearGradient>
        <linearGradient id="esvai" gradientUnits="userSpaceOnUse" x1={fx} y1="0" x2={W} y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".34" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="mascara"><rect x={fx} y="0" width={fw} height={H} fill="url(#esvai)" /></mask>
        <filter id="bf1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={40 * s * 0.5} /></filter>
        <filter id="bf2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={24 * s * 0.5} /></filter>
        <clipPath id="vidro"><path d={`M0,0 H${pw} C${pw * 0.87},${H * 0.3} ${pw * 0.87},${H * 0.7} ${pw},${H} H0 Z`} /></clipPath>
        <clipPath id="cartao"><rect width={W} height={H} rx={raio} ry={raio} /></clipPath>
      </defs>
      <g clipPath="url(#cartao)">
        {foto ? (
          <g>
            <image href={foto} x={-W * 0.125} y={-H * 0.125} width={W * 1.25} height={H * 1.25} preserveAspectRatio="xMidYMid slice" filter="url(#bf1)" />
            <image href={foto} x={fx} y="0" width={fw} height={H} preserveAspectRatio="xMaxYMid slice" mask="url(#mascara)" />
            <g clipPath="url(#vidro)">
              <image href={foto} x={-pw * 0.125} y={-H * 0.125} width={pw * 1.25} height={H * 1.25} preserveAspectRatio="xMidYMid slice" filter="url(#bf2)" />
              <g opacity=".58">
                <rect width={pw} height={H} fill="url(#tema)" />
                <rect width={pw} height={H} fill="url(#brilho)" />
                <rect width={pw} height={H} fill="url(#vinco)" />
              </g>
              <rect width={pw} height={H} fill="#000" opacity=".1" />
              <rect width={pw} height={H} fill="url(#reflexo)" />
              <rect width={pw} height={H} fill="url(#vertical)" />
            </g>
            <path d={`M${pw},0 C${pw * 0.87},${H * 0.3} ${pw * 0.87},${H * 0.7} ${pw},${H}`} fill="none" stroke="url(#fio)" strokeWidth={Math.max(2, s * 0.8)} />
          </g>
        ) : (
          <g>
            <rect width={W} height={H} fill="url(#tema)" />
            <rect width={W} height={H} fill="url(#brilho)" />
            <rect width={W} height={H} fill="url(#vinco)" />
            <rect width={W} height={H} fill="url(#sombra)" />
          </g>
        )}
      </g>
      <rect x={0.75 * s} y={0.75 * s} width={W - 1.5 * s} height={H - 1.5 * s} rx={raio} ry={raio} fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth={1.5 * s} />
    </svg>
  );

  const msg = g.message;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", color: "#fff", borderRadius: raio, overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, display: "flex" }}>{svg}</div>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 20 * s, width: "100%", height: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div style={{ display: "flex", fontSize: 10 * s, fontWeight: 600, letterSpacing: 0.08 * 10 * s, textTransform: "uppercase", padding: `${4 * s}px ${12 * s}px`, borderRadius: 999, border: `${s}px solid rgba(255,255,255,0.35)`, backgroundColor: "rgba(255,255,255,0.15)" }}>Gift Card</div>
            {!foto ? <div style={{ display: "flex", fontSize: 11 * s, fontWeight: 500, opacity: 0.9 }}>{g.business_name}</div> : null}
          </div>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: foto ? "56%" : "64%" }}>
            {foto ? <div style={{ display: "flex", fontSize: 11 * s, fontWeight: 500, opacity: 0.9, marginBottom: 4 * s }}>{g.business_name}</div> : null}
            {g.to_name ? <div style={{ display: "flex", fontSize: 12 * s, opacity: 0.85 }}>{`Para ${g.to_name}`}</div> : null}
            <div style={{ display: "flex", fontSize: 38 * s, fontWeight: 700, lineHeight: 1, letterSpacing: -0.02 * 38 * s }}>{valor}</div>
            {msg ? <div style={{ display: "block", fontSize: 12.5 * s, lineHeight: 1.3, marginTop: 6 * s, opacity: 0.9, lineClamp: 2 }}>{`“${msg}”`}</div> : null}
            {g.from_name ? <div style={{ display: "flex", fontSize: 11.5 * s, marginTop: 8 * s, opacity: 0.85 }}>{`de ${g.from_name}`}</div> : null}
          </div>
        </div>
        <div style={{ position: "absolute", bottom: 16 * s, right: 16 * s, display: "flex", fontSize: 16 * s, fontWeight: 700, letterSpacing: 0.2 * 16 * s, padding: `${6 * s}px ${16 * s}px`, borderRadius: 999, border: `${s}px solid rgba(255,255,255,0.45)`, backgroundColor: "rgba(255,255,255,0.22)" }}>{codigo}</div>
      </div>
    ),
    { width: W, height: H },
  );
}
