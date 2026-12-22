import sharp from "sharp";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { createClient } from "@/lib/supabase/server";
import { renderGiftOg } from "@/lib/giftOg";

export const dynamic = "force-dynamic";

// A fonte padrão do PDF só entende Latin-1: o que sair disso vira "?".
const limpo = (s: string) => s.replace(/[^\u0020-\u007E\u00A0-\u00FF]/g, "?");

/** Gift em PDF (A4) pra imprimir: a arte, o código e o aviso de uso único. Só depois de liberado. */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_gift_card", { p_code: code });
  const g = data as { code: string; value_cents: number; status: string; business_name: string; to_name: string | null } | null;
  if (!g) return new Response("Gift não encontrado", { status: 404 });
  if (g.status !== "paid") return new Response("Gift ainda não liberado ou já utilizado", { status: 403 });

  const png = Buffer.from(await (await renderGiftOg(code)).arrayBuffer());
  const jpg = await sharp(png).flatten({ background: "#ffffff" }).jpeg({ quality: 90 }).toBuffer();

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const img = await pdf.embedJpg(jpg);
  const preto = rgb(0.07, 0.08, 0.09);
  const cinza = rgb(0.4, 0.42, 0.45);
  const centro = (t: string, y: number, tam: number, f = normal, cor = preto) =>
    page.drawText(t, { x: (595 - f.widthOfTextAtSize(t, tam)) / 2, y, size: tam, font: f, color: cor });

  const negocio = limpo(g.business_name);
  const curto = g.code.replace(/^GIFT-/i, "");
  const valor = limpo((g.value_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));

  centro(`Gift card ${negocio}`, 770, 22, negrito);
  centro(`Valor ${valor}`, 745, 13, normal, cinza);
  const w = 515, h = (w * 630) / 1200;
  page.drawImage(img, { x: 40, y: 735 - 30 - h, width: w, height: h });

  let y = 735 - 30 - h - 60;
  centro("CÓDIGO DO PRESENTE", y, 11, normal, cinza);
  centro(curto.split("").join(" "), y - 42, 34, negrito);
  y -= 100;
  page.drawRectangle({ x: 40, y: y - 62, width: w, height: 62, color: rgb(1, 0.957, 0.878) });
  page.drawText("Uso único.", { x: 56, y: y - 24, size: 12, font: negrito, color: rgb(0.42, 0.29, 0.04) });
  page.drawText("Este gift só pode ser utilizado uma única vez. Depois que o atendimento der baixa,", { x: 56, y: y - 40, size: 10.5, font: normal, color: rgb(0.42, 0.29, 0.04) });
  page.drawText("o código deixa de valer.", { x: 56, y: y - 53, size: 10.5, font: normal, color: rgb(0.42, 0.29, 0.04) });
  y -= 110;
  centro(`Como usar: leve esta folha a ${negocio} e mostre o código ao atendimento.`, y, 11.5, normal, preto);
  centro("O atendimento confere o código e dá baixa no valor do presente.", y - 18, 11.5, normal, cinza);

  const bytes = await pdf.save();
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="gift-${curto}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
