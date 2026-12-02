import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";

/**
 * Capa de compartilhamento (1200x630) com a logo da marca no centro e o fundo todo na cor da logo.
 * Serve para logo quadrada cheia (com fundo próprio), que no WhatsApp aparecia pequena num quadrado
 * solto. Cores do degradê pela URL: ?c1=E8403A&c2=8E1A1A (sem o #).
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(req.url);
  const hex = (v: string | null, padrao: string) => (v && /^[0-9a-fA-F]{6}$/.test(v) ? `#${v}` : padrao);
  const c1 = hex(url.searchParams.get("c1"), "#B11D29");
  const c2 = hex(url.searchParams.get("c2"), "#5A0F16");
  const supabase = await createClient();
  const { data: business } = await supabase.from("businesses").select("logo_url").eq("slug", slug).maybeSingle();
  const logo = business?.logo_url ?? null;
  return new ImageResponse(
    (
      <div style={{ height: "100%", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)` }}>
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" width={520} height={520} style={{ width: 520, height: 520 }} />
        )}
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
