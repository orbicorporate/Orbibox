import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { createClient } from "@/lib/supabase/server";
import { fotoEmDataUri } from "@/lib/giftOg";
import { renderGiftCartao } from "@/lib/giftCartao";

export const dynamic = "force-dynamic";

// A fonte padrão do PDF só entende Latin-1: o que sair disso vira "?".
const limpo = (s: string) => s.replace(/[^\u0020-\u007E\u00A0-\u00FF]/g, "?");

/** Gift em PDF (A4) pra imprimir: o cartão igual ao da tela, o aviso de uso único e como usar. Só depois de liberado. */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_gift_card", { p_code: code });
  const g = data as { code: string; value_cents: number; from_name: string | null; to_name: string | null; message: string | null; status: string; business_name: string; art_url: string | null; art_theme: string | null } | null;
  if (!g) return new Response("Gift não encontrado", { status: 404 });
  if (g.status !== "paid") return new Response("Gift ainda não liberado ou já utilizado", { status: 403 });

  const foto = g.art_url ? await fotoEmDataUri(g.art_url) : null;
  const png = Buffer.from(await (await renderGiftCartao(g, foto, 1600)).arrayBuffer());

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const img = await pdf.embedPng(png);
  const preto = rgb(0.07, 0.08, 0.09);
  const cinza = rgb(0.4, 0.42, 0.45);
  const centro = (t: string, y: number, tam: number, f = normal, cor = preto) =>
    page.drawText(t, { x: (595 - f.widthOfTextAtSize(t, tam)) / 2, y, size: tam, font: f, color: cor });

  const negocio = limpo(g.business_name);

  // O cartão grande no alto, na proporção de 1,6 por 1 da tela.
  const w = 495, h = w / 1.6;
  const topo = 842 - 60;
  page.drawImage(img, { x: (595 - w) / 2, y: topo - h, width: w, height: h });

  let y = topo - h - 46;
  const marrom = rgb(0.42, 0.29, 0.04);
  page.drawRectangle({ x: 50, y: y - 62, width: 495, height: 62, color: rgb(1, 0.957, 0.878) });
  page.drawText("Uso único.", { x: 66, y: y - 24, size: 12, font: negrito, color: marrom });
  page.drawText("Este gift só pode ser utilizado uma única vez. Depois que o atendimento der baixa,", { x: 66, y: y - 40, size: 10.5, font: normal, color: marrom });
  page.drawText("o código deixa de valer.", { x: 66, y: y - 53, size: 10.5, font: normal, color: marrom });
  y -= 110;
  centro(`Como usar: leve esta folha a ${negocio} e mostre o código ao atendimento.`, y, 11.5, normal, preto);
  centro("O atendimento confere o código e dá baixa no valor do presente.", y - 18, 11.5, normal, cinza);

  const bytes = await pdf.save();
  const curto = g.code.replace(/^GIFT-/i, "");
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="gift-${curto}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
