import { LembrarCartao } from "./LembrarCartao";
import { VoucherQRCode } from "@/components/mobile/VoucherQRCode";

export type Cartao = {
  negocio: string; slug: string; nome: string; pontos_ativo: boolean; saldo: number;
  premios: { nome: string; pontos: number }[];
  clube: { nome: string; status: string; valido_ate: string | null; usos_mes: number; restantes: number; dias: number[]; hora_inicio: string | null; hora_fim: string | null; regras: string | null } | null;
};

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const hora = (h: string) => { const [hh, mm] = h.split(":"); return mm === "00" ? `${Number(hh)}h` : `${Number(hh)}h${mm}`; };

function diasTexto(dias: number[]) {
  if (dias.length === 7) return "todos os dias";
  return [...dias].sort().map((d) => DIAS[d]).join(", ");
}

/** Visual do cartão do cliente: saldo de pontos, prêmios e o clube 2 por 1. */
export function CartaoView({ c, token, appUrl }: { c: Cartao; token: string; appUrl: string }) {
  const mostrarPontos = c.pontos_ativo;
  const proximo = c.premios.find((p) => p.pontos > c.saldo);
  const podeTrocar = [...c.premios].reverse().find((p) => p.pontos <= c.saldo);

  return (
    <div className="min-h-dvh" style={{ background: "linear-gradient(160deg, #EAF0FF 0%, #F1ECFF 48%, #E6F7F0 100%)" }}>
      <LembrarCartao slug={c.slug} token={token} />
      <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col gap-3 px-5 pb-10 pt-10">
        <div className="text-center">
          <p className="text-[13px] font-medium text-text-secondary">{c.negocio}</p>
          <h1 className="mt-1 font-[family-name:var(--font-manrope)] text-[26px] font-medium tracking-[-0.02em]">
            {c.nome ? `Oi, ${c.nome}!` : "Seu cartão"}
          </h1>
        </div>

        {mostrarPontos && (
          <section className="rounded-[28px] bg-white/70 p-5 ring-1 ring-white/70 backdrop-blur-xl">
            <p className="font-[family-name:var(--font-manrope)] text-[44px] font-medium leading-none tabular-nums">{c.saldo}</p>
            <p className="mt-1 text-[14px] text-text-secondary">pontos</p>
            {podeTrocar ? (
              <p className="mt-3 text-[14px] font-medium leading-snug">Você já pode trocar por {podeTrocar.nome}. É só mostrar este cartão ao garçom.</p>
            ) : proximo ? (
              <p className="mt-3 text-[14px] leading-snug">Faltam {proximo.pontos - c.saldo} pontos para ganhar {proximo.nome}.</p>
            ) : null}
            {c.premios.length > 0 && (
              <ul className="mt-4 flex flex-col gap-1.5">
                {c.premios.map((p) => (
                  <li key={p.nome} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-[14px] ring-1 ring-black/[0.05]">
                    <span className={c.saldo >= p.pontos ? "font-medium" : "text-text-secondary"}>{p.nome}</span>
                    <span className="text-[13px] text-text-secondary tabular-nums">{p.pontos} pontos</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {c.clube && c.clube.status === "ativo" && (
          <section className="rounded-[28px] bg-white/70 p-5 ring-1 ring-white/70 backdrop-blur-xl">
            <p className="text-[13px] font-medium text-text-secondary">{c.clube.nome}</p>
            <p className="mt-1 font-[family-name:var(--font-manrope)] text-[30px] font-medium leading-none tabular-nums">
              {c.clube.restantes} <span className="text-[16px] text-text-secondary">de {c.clube.usos_mes} usos neste mês</span>
            </p>
            <p className="mt-3 text-[13.5px] leading-snug text-text-secondary">
              Vale {diasTexto(c.clube.dias)}{c.clube.hora_inicio && c.clube.hora_fim ? `, das ${hora(c.clube.hora_inicio)} às ${hora(c.clube.hora_fim)}` : ""}.
              {c.clube.valido_ate ? ` Válido até ${c.clube.valido_ate.split("-").reverse().join("/")}.` : ""}
            </p>
            {c.clube.regras && <p className="mt-2 text-[13px] leading-snug text-text-secondary">{c.clube.regras}</p>}
          </section>
        )}

        <section className="flex flex-col items-center rounded-[28px] bg-white/70 p-5 ring-1 ring-white/70 backdrop-blur-xl">
          <VoucherQRCode code={`${appUrl}/admin/balcao?c=${token}`} size={176} legenda={null} />
          <p className="mt-3 text-center text-[13px] text-text-secondary">Mostre este QR ao garçom quando for pedir ou pagar.</p>
        </section>
      </main>
    </div>
  );
}
