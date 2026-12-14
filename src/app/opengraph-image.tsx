import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const alt = "Orbibox: venda mais e fidelize com um catálogo inteligente, bonito e organizado";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function foto(rel: string) {
  const buf = await readFile(path.join(process.cwd(), "public", rel));
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

/** Cartão de compartilhamento do link orbibox.app (WhatsApp, Instagram, LinkedIn). */
export default async function OpengraphImage() {
  const [homus, schnitzel] = await Promise.all([
    foto("clientes/vidaveg/20-homus-tradicional-100g.jpg"),
    foto("clientes/bernamoema/pratos-com-carne/wiener-schnitzel.jpg"),
  ]);

  const card = (src: string, nome: string, detalhe: string, preco: string, rot: number, top: number, left: number) => (
    <div
      style={{
        position: "absolute",
        top,
        left,
        width: 300,
        display: "flex",
        flexDirection: "column",
        padding: 12,
        borderRadius: 30,
        background: "#FFFFFF",
        boxShadow: "0 30px 60px -24px rgba(17,19,24,0.35)",
        transform: `rotate(${rot}deg)`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={276} height={176} style={{ width: 276, height: 176, objectFit: "cover", borderRadius: 22 }} />
      <div style={{ display: "flex", flexDirection: "column", padding: "14px 6px 6px" }}>
        <div style={{ fontSize: 24, color: "#111318" }}>{nome}</div>
        <div style={{ fontSize: 16, color: "#8A8D94", marginTop: 2 }}>{detalhe}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
          <div style={{ fontSize: 22, color: "#111318" }}>{preco}</div>
          <div style={{ display: "flex", background: "#111318", color: "#fff", fontSize: 16, padding: "9px 18px", borderRadius: 999 }}>Ver item</div>
        </div>
      </div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#EFEFEE" }}>
        <div style={{ position: "absolute", top: -140, right: -80, width: 640, height: 640, borderRadius: 999, background: "linear-gradient(135deg, #D9F3E6 0%, #CFEAF0 100%)", display: "flex" }} />

        <div style={{ position: "absolute", top: 64, left: 72, display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", width: 56, height: 56, borderRadius: 999, background: "#FFFFFF", alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", width: 34, height: 34, borderRadius: 999, background: "linear-gradient(135deg, #A3E4C2 0%, #6EC5D6 100%)" }} />
          </div>
          <div style={{ marginLeft: 16, fontSize: 34, color: "#111318", letterSpacing: -1 }}>orbibox</div>
        </div>

        <div style={{ position: "absolute", left: 72, top: 190, width: 600, display: "flex", flexWrap: "wrap", fontSize: 62, lineHeight: 1.12, letterSpacing: -2, color: "#111318" }}>
          <span style={{ marginRight: 16 }}>Venda</span>
          <span style={{ marginRight: 16 }}>mais</span>
          <span style={{ marginRight: 16 }}>e</span>
          <span style={{ marginRight: 16 }}>fidelize</span>
          <span style={{ marginRight: 16 }}>com</span>
          <span style={{ marginRight: 16 }}>um</span>
          <span style={{ marginRight: 16 }}>catálogo</span>
          <span style={{ marginRight: 16, color: "#B3122F", fontWeight: 700 }}>inteligente,</span>
          <span style={{ marginRight: 16, color: "#B3122F", fontWeight: 700 }}>bonito</span>
          <span style={{ marginRight: 16 }}>e</span>
          <span style={{ color: "#B3122F", fontWeight: 700 }}>organizado.</span>
        </div>

        <div style={{ position: "absolute", left: 72, bottom: 56, display: "flex", background: "#FFFFFF", borderRadius: 999, padding: "14px 26px", fontSize: 24, color: "#111318" }}>
          orbibox.app
        </div>

        {card(homus, "Homus tradicional", "Pote de 100 g", "R$ 18,90", -6, 48, 690)}
        {card(schnitzel, "Wiener schnitzel", "Prato da casa", "R$ 42,00", 5, 290, 870)}
      </div>
    ),
    { ...size },
  );
}
