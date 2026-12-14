const BASE = "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b";

/** Números reais do Orbibox da Jardineira Grill, de 6 de outubro a 14 de dezembro de 2026. */
const NUMEROS = [
  { valor: "6.460", rotulo: "visitas na página" },
  { valor: "9.201", rotulo: "cliques no total" },
  { valor: "675", rotulo: "toques em Reservar" },
  { valor: "419", rotulo: "conversas com a Orbi" },
];

const RANKING = [
  { titulo: "Rodízio", cliques: 4391, foto: `${BASE}/1791454523691-dhp6d5.jpg` },
  { titulo: "Pacotes", cliques: 595, foto: `${BASE}/1791512492146-bz56su.jpg` },
  { titulo: "Buffet", cliques: 560, foto: `${BASE}/1791454557676-rk8pst.jpg` },
  { titulo: "Ceia de Natal", cliques: 427, foto: `${BASE}/1792547318424-72b5dx.jpg` },
  { titulo: "Ano Novo", cliques: 374, foto: `${BASE}/1792674357099-8yh1c7.jpg` },
];

const OUTROS = [
  { valor: "88%", rotulo: "acessam pelo celular" },
  { valor: "69%", rotulo: "chegam do Instagram" },
  { valor: "554", rotulo: "chamadas no WhatsApp" },
];

const fmt = (n: number) => n.toLocaleString("pt-BR");

export function CaseJardineira() {
  const max = RANKING[0].cliques;
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          {NUMEROS.map((n) => (
            <div key={n.rotulo} className="rounded-[24px] bg-white p-5 ring-1 ring-black/[0.05] sm:p-6">
              <p className="font-[family-name:var(--font-manrope)] text-[40px] font-normal leading-none tracking-[-0.045em] sm:text-[52px]">{n.valor}</p>
              <p className="mt-3 text-[14px] text-text-secondary">{n.rotulo}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {OUTROS.map((o) => (
            <span key={o.rotulo} className="rounded-full bg-white px-4 py-2 text-[13px] ring-1 ring-black/[0.05]">
              {o.valor} <span className="text-text-secondary">{o.rotulo}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-[28px] bg-white p-5 ring-1 ring-black/[0.05] sm:p-7">
        <p className="text-[14px] text-text-secondary">O que mais chama a atenção</p>
        <ol className="mt-5 space-y-4">
          {RANKING.map((r, i) => (
            <li key={r.titulo} className="flex items-center gap-3 sm:gap-4">
              <span className="w-4 shrink-0 text-[13px] text-text-secondary">{i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.foto} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-[14px] bg-surface-soft object-cover sm:h-14 sm:w-14" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15px]">{r.titulo}</span>
                  <span className="shrink-0 text-[13px] text-text-secondary">{fmt(r.cliques)} cliques</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-soft">
                  <div className="h-full rounded-full bg-on-background" style={{ width: `${Math.max(6, (r.cliques / max) * 100)}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
