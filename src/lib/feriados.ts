/**
 * Feriados nacionais do Brasil, calculados sem depender de internet.
 * Datas fixas mais a Sexta-feira Santa (Páscoa menos 2 dias).
 * Usado para fechar a agenda de reservas e para a Orbi saber se uma data é feriado.
 */

const FIXOS: [number, number, string][] = [
  [1, 1, "Ano Novo"],
  [21, 4, "Tiradentes"],
  [1, 5, "Dia do Trabalho"],
  [7, 9, "Independência"],
  [12, 10, "Nossa Senhora Aparecida"],
  [2, 11, "Finados"],
  [15, 11, "Proclamação da República"],
  [20, 11, "Consciência Negra"],
  [25, 12, "Natal"],
];

function pascoa(ano: number): { mes: number; dia: number } {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return { mes, dia };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Mapa "AAAA-MM-DD" para o nome do feriado nacional daquele ano. */
export function feriadosNacionais(ano: number): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const [dia, mes, nome] of FIXOS) mapa.set(`${ano}-${pad(mes)}-${pad(dia)}`, nome);
  const p = pascoa(ano);
  const sexta = new Date(Date.UTC(ano, p.mes - 1, p.dia - 2));
  mapa.set(`${ano}-${pad(sexta.getUTCMonth() + 1)}-${pad(sexta.getUTCDate())}`, "Sexta-feira Santa");
  return mapa;
}

/** Nome do feriado nacional da data "AAAA-MM-DD", ou null se não for feriado. */
export function nomeFeriado(iso: string): string | null {
  const ano = Number(iso.slice(0, 4));
  if (!ano) return null;
  return feriadosNacionais(ano).get(iso) ?? null;
}
