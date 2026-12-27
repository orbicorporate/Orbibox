import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jardineira Grill · novo design",
  robots: { index: false, follow: false },
};

const B = "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b";
const FOTO = {
  logo: `${B}/logo-1792546852685-debkr0.png`,
  rodizio: `${B}/1791454523691-dhp6d5.jpg`,
  buffet: `${B}/1791454557676-rk8pst.jpg`,
  pacotes: `${B}/1791512492146-bz56su.jpg`,
  drinks: `${B}/1793910316509-55v7f1.jpg`,
  sobremesas: `${B}/1791512707627-cl98ar.jpg`,
  ceia: `${B}/1792547318424-72b5dx.jpg`,
  anoNovo: `${B}/1792674357099-8yh1c7.jpg`,
};

const GRAD = "linear-gradient(135deg,#AD69FA,#7521CB)";

const CATEGORIAS = [
  { nome: "Rodízio", foto: FOTO.rodizio, ativo: true },
  { nome: "Buffet", foto: FOTO.buffet },
  { nome: "Drinks", foto: FOTO.drinks },
  { nome: "Sobremesas", foto: FOTO.sobremesas },
];

function Icone({ d, cor = "#fff", tam = 22 }: { d: string; cor?: string; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function JardineiraNovoDesign() {
  return (
    <main style={{ background: "#E9E9E9", minHeight: "100vh", fontFamily: "var(--font-open-sans), 'Open Sans', system-ui, sans-serif", color: "#111" }}>
      <div style={{ maxWidth: 440, margin: "0 auto", background: "#F2F2F2", minHeight: "100vh", position: "relative", paddingBottom: 110 }}>
        <div style={{ padding: "28px 20px 0", display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Cabeçalho */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={FOTO.logo} alt="Jardineira Grill" style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover", background: "#fff" }} />
            <div style={{ flex: 1, lineHeight: 1.25 }}>
              <div style={{ fontSize: 13, color: "#5c5c5c", display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#1F9D55", display: "inline-block" }} />
                Aberto agora
              </div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>Jardineira Grill</div>
            </div>
            <div style={{ background: "#fff", borderRadius: 24, height: 44, padding: "0 14px", display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 15 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="#7521CB" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg>
              4,6
            </div>
          </div>

          {/* Título */}
          <h1 style={{ margin: "6px 0 0", fontSize: 44, lineHeight: 1.05, letterSpacing: "-0.03em", fontWeight: 300, color: "#6b6b6b" }}>
            O que vamos
            <br />
            <span style={{ fontWeight: 800, color: "#111" }}>celebrar</span> hoje?
          </h1>

          {/* Busca com IA */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#fff", borderRadius: 32, padding: "7px 7px 7px 20px", boxShadow: "0 8px 24px rgba(0,0,0,.07)" }}>
            <Icone d="M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z" cor="#6b6b6b" tam={20} />
            <input aria-label="Pergunte à Orbi" placeholder="Pergunte à Orbi..." style={{ flex: 1, minWidth: 0, border: 0, outline: 0, background: "none", font: "500 16px var(--font-open-sans), sans-serif", padding: "12px 0" }} />
            <button type="button" style={{ border: 0, background: "#111", color: "#fff", height: 48, borderRadius: 24, padding: "0 18px", display: "flex", alignItems: "center", gap: 8, font: "700 15px var(--font-open-sans), sans-serif", cursor: "pointer" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#C79AFB" aria-hidden="true"><path d="M12 2l2 6.5L20.5 10 14 12l-2 6.5L10 12 3.5 10 10 8.5zM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" /></svg>
              Orbi IA
            </button>
          </div>

          {/* Categorias */}
          <div style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px", padding: "0 20px", scrollbarWidth: "none" }}>
            {CATEGORIAS.map((c) => (
              <div key={c.nome} style={{ flex: "none", display: "flex", alignItems: "center", gap: 10, background: c.ativo ? "#111" : "#E4E4E4", color: c.ativo ? "#fff" : "#111", borderRadius: 30, padding: "6px 18px 6px 6px", fontWeight: 700, fontSize: 15 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.foto} alt="" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} />
                {c.nome}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: 20, fontWeight: 700 }}>Em destaque</span>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#6b6b6b" }}>Ver tudo</span>
          </div>

          {/* Card principal */}
          <div style={{ position: "relative", height: 280, borderRadius: 36, overflow: "hidden", background: "#222", color: "#fff", boxShadow: "0 14px 34px rgba(0,0,0,.16)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={FOTO.rodizio} alt="Rodízio" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.78))" }} />
            <div style={{ position: "absolute", left: 16, top: 16, background: "#fff", color: "#111", borderRadius: 20, padding: "6px 12px", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="#7521CB" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg>
              Mais procurado
            </div>
            <div style={{ position: "absolute", left: 20, bottom: 20, right: 90, lineHeight: 1.1 }}>
              <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em" }}>Rodízio completo</div>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 8 }}>R$ 262</div>
            </div>
            <div style={{ position: "absolute", right: 16, bottom: 16, width: 58, height: 58, borderRadius: "50%", background: GRAD, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icone d="M4 6h16v14H4zM8 3v5M16 3v5M4 10h16" />
            </div>
          </div>

          {/* Cards menores */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 12 }}>
            {[
              { t: "Ceia de Natal", p: "R$ 530", f: FOTO.ceia },
              { t: "Ano Novo", p: "R$ 585", f: FOTO.anoNovo },
            ].map((c) => (
              <div key={c.t} style={{ position: "relative", height: 200, borderRadius: 30, overflow: "hidden", background: "#222", color: "#fff" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.f} alt={c.t} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.8))" }} />
                <div style={{ position: "absolute", left: 14, bottom: 14, lineHeight: 1.15 }}>
                  <div style={{ fontSize: 17, fontWeight: 700 }}>{c.t}</div>
                  <div style={{ fontSize: 14, opacity: 0.9, marginTop: 2 }}>{c.p} por pessoa</div>
                </div>
              </div>
            ))}
          </div>

          {/* Clube */}
          <div style={{ background: "#fff", borderRadius: 30, padding: 18, display: "flex", alignItems: "center", gap: 14, boxShadow: "0 8px 24px rgba(0,0,0,.06)" }}>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: GRAD, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
              <Icone d="M7 4h10v4a5 5 0 0 1-10 0zM12 13v4M9 21h6" />
            </div>
            <div style={{ flex: 1, lineHeight: 1.25 }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>Clube Jardineira</div>
              <div style={{ fontSize: 14, color: "#6b6b6b" }}>Vouchers e vantagens, sem app</div>
            </div>
            <div style={{ background: "#111", color: "#fff", borderRadius: 22, height: 44, padding: "0 18px", display: "flex", alignItems: "center", fontWeight: 700, fontSize: 14 }}>Entrar</div>
          </div>
        </div>

        {/* Barra inferior */}
        <nav aria-label="Menu" style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", width: "min(400px, calc(100% - 40px))", bottom: 22, height: 66, borderRadius: 33, background: "#111", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 10px", zIndex: 10 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, height: 48, borderRadius: 24, padding: "0 18px", background: GRAD, color: "#fff", fontWeight: 700, fontSize: 14 }}>
            <Icone d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" tam={20} />
            Início
          </span>
          {["M5 6h14M5 12h14M5 18h9", "M3 12V4h8l10 10-8 8z", "M7 4h10v4a5 5 0 0 1-10 0zM12 13v4M9 21h6", "M4 10v10h16V10M3 10l2-6h14l2 6"].map((d) => (
            <span key={d} style={{ width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icone d={d} />
            </span>
          ))}
        </nav>
      </div>
    </main>
  );
}
