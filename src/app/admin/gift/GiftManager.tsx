"use client";

import { AtendenteModal } from "@/components/ui/AtendenteModal";
import { AvisoGiftLiberado } from "./AvisoGiftLiberado";
import { conferirSalvo } from "@/components/ui/AvisoSalvar";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { BotaoCompartilhar } from "@/components/compartilhar/Compartilhar";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { GiftArt } from "@/components/mobile/GiftArt";
import { ValidarGift } from "./ValidarGift";
import { GIFT_THEMES, type GiftTheme } from "@/lib/giftThemes";
import type { Database } from "@/lib/supabase/types";

type Settings = Database["public"]["Tables"]["gift_settings"]["Row"];
/** "30/10 às 13:26", no horário de Brasília. */
function quandoGift(iso: string) {
  const d = new Date(iso);
  const fmt = { timeZone: "America/Sao_Paulo" } as const;
  return `${d.toLocaleDateString("pt-BR", { ...fmt, day: "2-digit", month: "2-digit" })} às ${d.toLocaleTimeString("pt-BR", { ...fmt, hour: "2-digit", minute: "2-digit" })}`;
}

type Gift = { id: string; code: string; buyer_whatsapp?: string | null; value_cents: number; from_name: string | null; to_name: string | null; message: string | null; status: string; created_at: string; used_at?: string | null; liberado_por?: string | null; usado_por?: string | null };

function brl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

const STATUS = {
  pending: { label: "A liberar", cor: "#C2650A", fundo: "#FDEEDF" },
  paid: { label: "Liberado", cor: "#1F7A3D", fundo: "#DEF3E3" },
  used: { label: "Usado", cor: "#555960", fundo: "#ECEDE9" },
  canceled: { label: "Cancelado", cor: "#B0463C", fundo: "#FBE6E3" },
} as const;

export function GiftManager({ negocioNome, businessId, initialSettings, initialGifts }: { negocioNome: string; businessId: string; initialSettings: Settings | null; initialGifts: Gift[] }) {
  const supabase = createClient();
  const [enabled, setEnabled] = useState(initialSettings?.enabled ?? false);
  const [artUrl, setArtUrl] = useState(initialSettings?.art_url ?? null);
  const [artUrls, setArtUrls] = useState<string[]>(initialSettings?.art_urls ?? []);
  const [artTheme, setArtTheme] = useState<GiftTheme>((initialSettings?.art_theme as GiftTheme) ?? "roxo");
  const [minValue, setMinValue] = useState(String((initialSettings?.min_value_cents ?? 2000) / 100));
  const [gifts, setGifts] = useState(initialGifts);
  const [saved, setSaved] = useState(false);
  const [adicionandoFoto, setAdicionandoFoto] = useState(false);
  const [liberarCodigo, setLiberarCodigo] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ gift: Gift; negocio: string } | null>(null);

  async function salvar(patch: Partial<Settings>) {
    setSaved(false);
    const res = await supabase.from("gift_settings").upsert({
      business_id: businessId,
      enabled, art_url: artUrl, art_urls: artUrls, art_theme: artTheme, min_value_cents: parseInt(minValue, 10) * 100 || 2000,
      ...patch,
    }, { onConflict: "business_id" });
    if (!conferirSalvo(res)) return false;
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
    return true;
  }

  async function mudarTema(t: GiftTheme) {
    setArtTheme(t);
    await salvar({ art_theme: t });
  }

  async function toggle() {
    const v = !enabled;
    setEnabled(v);
    if (!(await salvar({ enabled: v }))) setEnabled(!v);
  }

  const [pedirNome, setPedirNome] = useState<string | null>(null);
  const [liberando, setLiberando] = useState(false);

  async function mudarStatus(id: string, status: "paid" | "canceled", atendente?: string) {
    setLiberando(true);
    const res = await supabase.from("gift_cards").update({ status, ...(status === "paid" ? { paid_at: new Date().toISOString(), liberado_por: atendente ?? null } : {}) }).eq("id", id);
    setLiberando(false);
    setPedirNome(null);
    if (!conferirSalvo(res)) return;
    setGifts((prev) => prev.map((g) => g.id === id ? { ...g, status, ...(status === "paid" ? { liberado_por: atendente ?? null } : {}) } : g));
    if (status === "paid") void abrirAviso(id);
  }

  async function abrirAviso(id: string) {
    const g = gifts.find((x) => x.id === id);
    if (!g) return;
    setAviso({ gift: g, negocio: negocioNome });
  }

  const pendentes = gifts.filter((g) => g.status === "pending");
  // Link que vem no WhatsApp do cliente: /admin/gift?liberar=CODIGO abre já pedindo a liberação.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("liberar");
    if (c) queueMicrotask(() => setLiberarCodigo(c));
  }, []);
  const paraLiberar = liberarCodigo ? gifts.find((g) => g.code === liberarCodigo && g.status === "pending") : undefined;

  return (
    <div className="mt-5 flex flex-col gap-4">
      {paraLiberar && (
        <div className="rounded-[22px] bg-surface-white p-4 ring-1 ring-divider">
          <p className="text-[15.5px] font-medium leading-snug">
            {paraLiberar.from_name || "Um cliente"} montou um gift de {brl(paraLiberar.value_cents)}{paraLiberar.to_name ? ` pra ${paraLiberar.to_name}` : ""}.
          </p>
          <p className="mt-1 text-[13px] leading-snug text-text-secondary">Código {paraLiberar.code}. Recebeu o pagamento? Libere e já avise quem comprou.</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => { setPedirNome(paraLiberar.id); setLiberarCodigo(null); }} className="min-h-[42px] flex-1 rounded-full bg-[#1F9E4C] text-[14px] font-medium text-white active:scale-[.98]">Liberar gift</button>
            <button onClick={() => setLiberarCodigo(null)} className="min-h-[42px] rounded-full bg-surface-soft px-5 text-[14px] text-text-secondary">Depois</button>
          </div>
        </div>
      )}
      {aviso && <AvisoGiftLiberado gift={aviso.gift} negocio={aviso.negocio} aoFechar={() => setAviso(null)} />}
      {(enabled || gifts.length > 0) && (
        <ValidarGift businessId={businessId} onUsado={(id, usedAt) => setGifts((prev) => prev.map((g) => (g.id === id ? { ...g, status: "used", used_at: usedAt } : g)))} />
      )}

      {/* Liga/desliga */}
      <div className="flex items-center justify-between rounded-[22px] border border-divider bg-surface-white p-5">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">Aceitar gift cards</p>
          <p className="mt-0.5 text-[13px] text-text-secondary">Mostra a opção de presentear na sua página.</p>
        </div>
        <button onClick={toggle} className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${enabled ? "bg-[#1F9E4C]" : "bg-surface-soft"}`}>
          <span className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-5" : ""}`} />
        </button>
      </div>

      {enabled && (
        <>
          {/* Arte: prévia, foto principal, mais fotos, cores e valor mínimo, nessa ordem. */}
          <div className="rounded-[24px] border border-divider bg-surface-white p-5">
            <p className="text-[15px] font-semibold">Como o gift aparece para o cliente</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-text-secondary">
              A prévia muda na hora. O cliente escolhe a foto e a cor na hora de montar o presente.
            </p>
            <div className="mt-4">
              <GiftArt valorCents={10000} paraQuem="Maria" deQuem="João" mensagem="Feliz aniversário!" negocio="Seu negócio" codigo="GIFT-EXEMPL" artUrl={artUrl} artTheme={artTheme} bloqueado={false} />
            </div>

            <p className="mt-6 text-[13px] font-semibold">Foto principal</p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-text-secondary">Já vem escolhida para o cliente. A foto entra quadrada, no fim do card.</p>
            <div className="mt-3">
              <ImageUpload value={artUrl} onChange={(url) => { setArtUrl(url); salvar({ art_url: url }); }} businessId={businessId} lockedRatio="quadrado" lockedReason="No gift a foto entra quadrada, no fim do card, se misturando com o degradê." />
            </div>

            <div className="mt-6 border-t border-divider pt-5">
              <p className="text-[13px] font-semibold">Mais fotos para o cliente escolher</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-text-secondary">
                Opcional. O cliente vê a foto principal e estas, e pode também escolher ficar sem foto.
              </p>
              {artUrls.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {artUrls.map((u) => (
                    <div key={u} className="relative h-[72px] w-[72px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={u} alt="" className="h-full w-full rounded-2xl object-cover ring-1 ring-divider" />
                      <button
                        type="button"
                        aria-label="Tirar esta foto"
                        onClick={() => { const n = artUrls.filter((x) => x !== u); setArtUrls(n); salvar({ art_urls: n }); }}
                        className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-on-background text-[13px] leading-none text-white"
                      >×</button>
                    </div>
                  ))}
                </div>
              )}
              {artUrls.length < 5 && !adicionandoFoto && (
                <button type="button" onClick={() => setAdicionandoFoto(true)} className="mt-3 flex min-h-[44px] items-center gap-2 rounded-full border border-divider bg-surface-white px-5 text-[14px] font-medium active:scale-[0.98]">
                  <span aria-hidden className="text-[18px] leading-none">+</span> Adicionar outra foto
                </button>
              )}
              {artUrls.length >= 5 && <p className="mt-3 text-[12px] text-text-tertiary">Limite de 5 fotos extras. Toque no × de uma para trocar.</p>}
              {adicionandoFoto && (
                <div className="mt-3 rounded-[20px] bg-surface-soft p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] font-medium">Nova foto</p>
                    <button type="button" onClick={() => setAdicionandoFoto(false)} className="text-[13px] text-text-secondary underline-offset-2 hover:underline">Fechar</button>
                  </div>
                  <div className="mt-3">
                    <ImageUpload value={null} onChange={(url) => { if (!url) return; if (!artUrls.includes(url)) { const n = [...artUrls, url]; setArtUrls(n); salvar({ art_urls: n }); } setAdicionandoFoto(false); }} businessId={businessId} lockedRatio="quadrado" lockedReason="No gift a foto entra quadrada, no fim do card." />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-divider pt-5">
              <p className="text-[13px] font-semibold">Cores</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-text-secondary">A cor que vem escolhida. O cliente pode trocar por outra.</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {(Object.keys(GIFT_THEMES) as GiftTheme[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => mudarTema(t)}
                    aria-label={GIFT_THEMES[t].label}
                    aria-pressed={artTheme === t}
                    className={`h-11 w-11 shrink-0 rounded-full transition-shadow ${artTheme === t ? "ring-2 ring-offset-2 ring-on-background" : ""}`}
                    style={{ background: GIFT_THEMES[t].swatch }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-divider pt-5">
              <p className="text-[13px] font-semibold">Valor mínimo</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-text-secondary">O cliente não consegue montar um gift abaixo desse valor.</p>
              <div className="mt-2.5 flex items-center gap-2">
                <span className="text-[14px] text-text-tertiary">R$</span>
                <input value={minValue} onChange={(e) => setMinValue(e.target.value.replace(/\D/g, ""))} onBlur={() => salvar({})} inputMode="numeric" className="w-24 rounded-full border border-divider bg-surface-white px-4 py-2 text-[14px] outline-none focus:border-on-background" />
              </div>
            </div>
          </div>

          {/* Pedidos a liberar */}
          <div className="rounded-[24px] border border-divider bg-surface-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold">Gifts gerados</p>
              {pendentes.length > 0 && <span className="rounded-full bg-[#FDEEDF] px-2.5 py-1 text-[11.5px] font-bold text-[#C2650A]">{pendentes.length}</span>}
            </div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-text-secondary">
              Quando o cliente pagar (por fora, como combinado), toque em Liberar. Depois de liberado, aqui você revê o gift, copia o link para encaminhar e avisa quem comprou.
            </p>

            {gifts.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-divider px-4 py-5 text-center">
                <p className="text-[14px] font-medium">Nenhum gift ainda</p>
                <p className="mx-auto mt-1 max-w-[260px] text-[12.5px] leading-snug text-text-secondary">
                  Assim que um cliente montar um gift, ele aparece bem aqui. Recebeu o pagamento? É só tocar em Liberar.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                {gifts.map((g) => {
                  const st = STATUS[g.status as keyof typeof STATUS] ?? STATUS.pending;
                  return (
                    <div key={g.id} className="rounded-[18px] border border-divider bg-surface-white px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-[15px] font-bold">{brl(g.value_cents)}</p>
                            <span className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold" style={{ color: st.cor, backgroundColor: st.fundo }}>{st.label}</span>
                          </div>
                          <p className="mt-0.5 truncate text-[12px] text-text-tertiary">
                            {g.to_name ? `Para ${g.to_name}` : "Sem destinatário"}{g.from_name ? ` · de ${g.from_name}` : ""} · {g.code}
                          </p>
                          <p className="mt-0.5 truncate text-[12px] text-text-tertiary">
                            Gerado {quandoGift(g.created_at)}{g.status === "used" && g.used_at ? ` · Usado ${quandoGift(g.used_at)}${g.usado_por ? ` por ${g.usado_por}` : ""}` : ""}{g.liberado_por ? ` · Liberado por ${g.liberado_por}` : ""}
                          </p>
                        </div>
                        {g.status === "pending" && (
                          <div className="flex shrink-0 gap-1.5">
                            <button onClick={() => setPedirNome(g.id)} className="rounded-full bg-[#1F9E4C] px-3.5 py-2 text-[12.5px] font-semibold text-white">Liberar</button>
                            <button onClick={() => mudarStatus(g.id, "canceled")} className="rounded-full bg-surface-soft px-3 py-2 text-[12.5px] font-medium text-text-secondary">✕</button>
                          </div>
                        )}
                      </div>
                      {(g.status === "paid" || g.status === "used") && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <Link href={`/gift/${g.code}?de=/admin/gift`} className="rounded-full bg-surface-soft px-3.5 py-2 text-[12.5px] font-medium text-text-secondary">Ver gift</Link>
                          {g.status === "paid" && (
                            <>
                              <BotaoCompartilhar
                                alvo={{ url: `/gift/${g.code}`, titulo: "Gift card", rotulo: "Gift card", marca: negocioNome, capa: `/gift/${g.code}/capa`, texto: `${g.from_name ? g.from_name + " te enviou" : "Você ganhou"} um presente de ${negocioNome}:` }}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F9E4C] px-3.5 py-2 text-[12.5px] font-semibold text-white"
                                tam={14}
                              >
                                <span>Encaminhar link</span>
                              </BotaoCompartilhar>
                              <button onClick={() => void abrirAviso(g.id)} className="rounded-full bg-surface-soft px-3.5 py-2 text-[12.5px] font-medium text-text-secondary">Avisar quem comprou</button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {saved && (
            <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center">
              <span className="orbi-green-gradient rounded-full px-4 py-2 text-[13px] font-semibold text-white shadow-lg">Salvo ✓</span>
            </div>
          )}
        </>
      )}
      {pedirNome && (
        <AtendenteModal
          titulo="Quem está liberando?"
          descricao="Seu nome fica gravado junto com a liberação deste gift. O dono vê quem liberou cada um."
          confirmar="Liberar gift"
          ocupado={liberando}
          onCancelar={() => setPedirNome(null)}
          onConfirmar={(nome) => void mudarStatus(pedirNome, "paid", nome)}
        />
      )}
    </div>
  );
}
