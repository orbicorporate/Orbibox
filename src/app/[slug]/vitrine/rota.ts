/**
 * Endereços da página pública. Cada tela tem o seu no "#", e os links antigos (?v=, ?cardapio=1,
 * ?tab=vitrine, /p/ID...) continuam valendo: aqui eles viram a tela certa. Serve ao servidor e ao navegador.
 */
export function rotaDoEndereco(caminho: string, q: URLSearchParams): string {
  const item = caminho.match(/^\/[^/]+\/p\/([^/]+)/);
  if (item) return `/item/${item[1]}`;
  const v = q.get("v");
  if (v) return `vouchers/voucher/${encodeURIComponent(v)}`;
  if (q.get("delivery") === "1") return "/delivery/1";
  if (q.get("cardapio") === "1") return "cardapio";
  if (q.get("materiais") === "1") return "/materiais/1";
  if (q.get("reserva") === "1") return "reservar";
  if (q.get("presentear") === "1") return "presente";
  if (q.get("chat") === "1") return `/orbi/${encodeURIComponent(q.get("msg") || "1")}`;
  if (q.get("tour") === "1") return "/editar/1";
  const tab = q.get("tab");
  if (tab === "conhecer") return "casa";
  if (tab === "vitrine") return q.get("cat") ? `catalogo/cat/${encodeURIComponent(q.get("cat")!)}` : "catalogo";
  return "";
}
