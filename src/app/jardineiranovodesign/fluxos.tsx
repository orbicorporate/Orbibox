"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { nomeFeriado } from "@/lib/feriados";
import { GIFT_THEMES, type GiftTheme } from "@/lib/giftThemes";
import { abrir, CardFoto, Check, guardar, Ic, ir, lerGuardado, mascaraTel, reais, SEM_CONTATO, Teste, voltar, zap, type Contato, type Dados } from "./base";
import s from "./vitrine.module.css";

/** Topo das telas que não estão no menu: só o voltar. */
function Topo() {
  return <button type="button" className={s.redondo} aria-label="Voltar" onClick={voltar}><Ic n="voltar" /></button>;
}

/* ---------- cardápio ---------- */
export function Cardapio({ d }: { d: Dados }) {
  const [ativa, setAtiva] = useState(d.secoes[0]?.id);
  const trilho = useRef<HTMLDivElement>(null);
  const travado = useRef(false);

  // A categoria marcada acompanha a rolagem da página.
  useEffect(() => {
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      if (travado.current) return;
      const secoes = Array.from(document.querySelectorAll<HTMLElement>("[data-secao]"));
      const atual = secoes.filter((el) => el.getBoundingClientRect().top <= 140).pop() ?? secoes[0];
      if (atual?.dataset.secao) setAtiva(atual.dataset.secao);
    };
    const rolou = () => { if (!quadro) quadro = requestAnimationFrame(medir); };
    window.addEventListener("scroll", rolou, { passive: true });
    return () => { window.removeEventListener("scroll", rolou); cancelAnimationFrame(quadro); };
  }, []);
  useEffect(() => {
    const t = trilho.current, b = t?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (t && b) t.scrollTo({ left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2 });
  }, [ativa]);

  function escolher(id: string) {
    travado.current = true;
    setTimeout(() => { travado.current = false; }, 400);
    setAtiva(id);
    const el = document.querySelector(`[data-secao="${id}"]`);
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 88);
  }

  return (
    <div className={s.tela}>
      <h1 className={s.h1}>Do <b>corte nobre</b> ao mar</h1>
      {d.pdf && <a href={d.pdf} target="_blank" rel="noopener noreferrer" className={s.pilula} style={{ alignSelf: "flex-start" }}><Ic n="baixar" t={19} />Cardápio em PDF</a>}
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#f2f2f2", margin: "-6px -20px", padding: "10px 20px" }}>
        <div className={s.pilulas} ref={trilho} style={{ position: "relative" }}>
          {d.secoes.map((x) => <button key={x.id} type="button" aria-pressed={ativa === x.id} className={`${s.pilula} ${ativa === x.id ? s.pilulaOn : ""}`} onClick={() => escolher(x.id)}>{x.nome}</button>)}
        </div>
      </div>
      {d.secoes.map((x) => {
        const com = x.pratos.filter((p) => p.foto), sem = x.pratos.filter((p) => !p.foto);
        return (
          <section key={x.id} data-secao={x.id} style={{ marginBottom: 12 }}>
            <div className={s.linhaTitulo} style={{ marginBottom: 10 }}><h2 className={s.h2}>{x.nome}</h2><span style={{ fontSize: 14, color: "var(--suave)" }}>{x.pratos.length}</span></div>
            <div className={s.grade}>
              {com.map((p, n) => <CardFoto key={p.id} nome={p.nome} sub={p.preco != null ? reais(p.preco) : null} foto={p.foto} alto={com.length % 2 === 1 && n === 0 ? 220 : 176} largo={com.length % 2 === 1 && n === 0} onClick={() => abrir("prato", p.id)} />)}
            </div>
            {sem.length > 0 && <p className={s.apoio} style={{ marginTop: com.length ? 12 : 0, fontSize: 15 }}>{com.length ? "Também tem " : ""}{sem.map((p) => p.nome).join(", ")}.</p>}
          </section>
        );
      })}
    </div>
  );
}

/* ---------- presente ---------- */
export function Presente({ d, gift }: { d: Dados; gift: { foto: string | null; minimo: number } }) {
  const opcoes = [1, 1.5, 2].map((m) => Math.round((gift.minimo * m) / 10) * 10);
  const [valor, setValor] = useState<number | null>(opcoes[0]);
  const [outro, setOutro] = useState("");
  const [para, setPara] = useState("");
  const [de, setDe] = useState(() => lerGuardado<Contato>("contato", SEM_CONTATO).nome);
  const [cor, setCor] = useState<GiftTheme | null>(gift.foto ? null : "preto");
  const [recado, setRecado] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const total = valor ?? (Number(outro) || 0);

  const cartao = (
    <div className={s.gift} style={cor ? { background: GIFT_THEMES[cor].swatch } : undefined}>
      {gift.foto && !cor && <Image src={gift.foto} alt="" fill sizes="440px" style={{ objectFit: "cover" }} priority />}
      <div style={{ top: 20, display: "flex", alignItems: "center", gap: 10 }}>{d.logo && <span className={s.bolinha} style={{ width: 40, height: 40, background: "#fff" }}><Image src={d.logo} alt="" fill sizes="40px" /></span>}<span style={{ fontSize: 15, fontWeight: 700 }}>{d.nome}</span></div>
      <div style={{ bottom: 18, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, lineHeight: 1.2 }}>
        <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 13 }}>{para.trim() ? "Para" : "Gift card"}</span><span style={{ display: "block", fontSize: 18, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{para.trim() || "Para você"}</span></span>
        <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-.02em", whiteSpace: "nowrap" }}>{reais(total)}</span>
      </div>
    </div>
  );

  function criar() {
    if (total < gift.minimo) return setErro(`O valor mínimo é ${reais(gift.minimo)}.`);
    setErro(null); setFeito(true); window.scrollTo(0, 0);
  }

  if (feito) return (
    <div className={s.tela}><div className={s.feito}>
      <Check />
      <h1 className={s.h1}>Presente <b>pronto</b></h1>
      {cartao}
      {recado.trim() && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>“{recado.trim()}”{de.trim() && <span style={{ color: "var(--suave)" }}> {de.trim()}</span>}</p>}
      <ol className={s.passos}><li>Combine o pagamento no WhatsApp</li><li>{d.nome} libera o cartão</li><li>Você envia o link para {para.trim() || "quem vai ganhar"}</li></ol>
      <Teste />
      <button type="button" className={s.botaoEscuro} style={{ minHeight: 56, borderRadius: 28 }} onClick={() => ir("")}>Voltar ao início</button>
    </div></div>
  );

  return (
    <div className={`${s.tela} ${s.comBarra}`}>
      <Topo />
      <h1 className={s.h1}>Presenteie com um <b>grande jantar</b></h1>
      {cartao}
      <div className={s.cores} role="radiogroup" aria-label="Arte do cartão">
        {gift.foto && <button type="button" role="radio" aria-checked={cor === null} aria-label="Foto" className={`${s.cor} ${cor === null ? s.corOn : ""}`} onClick={() => setCor(null)}><Image src={gift.foto} alt="" fill sizes="44px" style={{ objectFit: "cover", borderRadius: "50%" }} /></button>}
        {(Object.keys(GIFT_THEMES) as GiftTheme[]).map((k) => <button key={k} type="button" role="radio" aria-checked={cor === k} aria-label={GIFT_THEMES[k].label} className={`${s.cor} ${cor === k ? s.corOn : ""}`} style={{ background: GIFT_THEMES[k].swatch }} onClick={() => setCor(k)} />)}
      </div>
      <div>
        <h2 className={s.h2} style={{ marginBottom: 12 }}>Valor</h2>
        <div className={s.valores} role="group" aria-label="Valor">
          {opcoes.map((o) => <button key={o} type="button" aria-pressed={valor === o} className={`${s.pilula} ${valor === o ? s.pilulaOn : ""}`} onClick={() => { setValor(o); setErro(null); }}>{reais(o)}</button>)}
          <button type="button" aria-pressed={valor === null} className={`${s.pilula} ${valor === null ? s.pilulaOn : ""}`} onClick={() => setValor(null)}>Outro</button>
        </div>
        {valor === null && <label className={s.campo} style={{ marginTop: 12 }}><span>A partir de {reais(gift.minimo)}</span><input autoFocus inputMode="numeric" value={outro} onChange={(e) => { setOutro(e.target.value.replace(/\D/g, "").slice(0, 5)); setErro(null); }} placeholder="R$" /></label>}
        {erro && <p className={s.erro} role="alert" style={{ marginTop: 10 }}>{erro}</p>}
      </div>
      <div className={s.grade}>
        <label className={s.campo}><span>Para</span><input value={para} onChange={(e) => setPara(e.target.value.slice(0, 40))} autoComplete="off" /></label>
        <label className={s.campo}><span>De</span><input value={de} onChange={(e) => setDe(e.target.value.slice(0, 40))} autoComplete="given-name" /></label>
      </div>
      <label className={s.campo}><span>Recado (opcional)</span><textarea rows={3} value={recado} onChange={(e) => setRecado(e.target.value.slice(0, 200))} /></label>
      <div className={s.barra}><span className={s.barraTexto}>Gift card<b>{reais(total)}</b></span><button type="button" className={`${s.botaoEscuro}`} onClick={criar}>Criar presente</button></div>
    </div>
  );
}

/* ---------- reservar ---------- */
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const p2 = (n: number) => String(n).padStart(2, "0");
const chave = (x: Date) => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`;
const min = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
const hora = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? p2(m % 60) : ""}`;
/** Agora no horário de Brasília, onde o restaurante está. */
function agoraBR() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return new Date(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
}

export function Reservar({ d, cfg, motivo, tirarMotivo }: { d: Dados; cfg: NonNullable<Dados["reserva"]>; motivo: string | null; tirarMotivo: () => void }) {
  const [agora] = useState(agoraBR);
  const horas = useMemo(() => { const o: number[] = []; for (let m = min(cfg.abre); m <= min(cfg.fecha); m += cfg.intervalo_min) o.push(m); return o; }, [cfg]);
  const livre = (x: Date, m: number) => new Date(x.getFullYear(), x.getMonth(), x.getDate(), 0, m).getTime() >= agora.getTime() + cfg.antecedencia_min * 60000;
  const dias = useMemo(() => {
    const o: Date[] = [];
    for (let i = 0; i <= cfg.dias_a_frente && o.length < 21; i++) {
      const x = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
      if (!cfg.dias.includes(x.getDay()) || cfg.datas_fechadas?.includes(chave(x)) || (cfg.fechar_feriados && nomeFeriado(chave(x)))) continue;
      // Hoje só aparece se ainda houver horário livre.
      if (new Date(x.getFullYear(), x.getMonth(), x.getDate(), 0, min(cfg.fecha)).getTime() >= agora.getTime() + cfg.antecedencia_min * 60000) o.push(x);
    }
    return o;
  }, [cfg, agora]);
  const [dia, setDia] = useState<Date | undefined>(dias[0]);
  const [m, setM] = useState<number | null>(null);
  const [pessoas, setPessoas] = useState(2);
  const [nome, setNome] = useState(() => lerGuardado<Contato>("contato", SEM_CONTATO).nome);
  const [tel, setTel] = useState(() => lerGuardado<Contato>("contato", SEM_CONTATO).tel);
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const contato = useRef<HTMLInputElement>(null);

  const turnos = [{ nome: "Almoço", horas: horas.filter((h) => h < 17 * 60) }, { nome: "Jantar", horas: horas.filter((h) => h >= 17 * 60) }].filter((t) => t.horas.length);
  const quando = dia ? `${DIAS[dia.getDay()]}, ${dia.getDate()} ${MESES[dia.getMonth()]}` : "";
  const gente = `${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}`;

  function reservar() {
    if (m === null) return;
    if (!nome.trim()) { setErro("Diga seu nome para a reserva."); contato.current?.focus(); return; }
    const n = tel.replace(/\D/g, "");
    if (n && n.length < 10) return setErro("Digite o WhatsApp com DDD ou deixe em branco.");
    setErro(null); guardar("contato", { nome: nome.trim(), tel }); setFeito(true); window.scrollTo(0, 0);
  }

  if (feito && m !== null) return (
    <div className={s.tela}><div className={s.feito}>
      <Check />
      <h1 className={s.h1}>Pedido <b>enviado</b></h1>
      <div className={s.card} style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", justifyContent: "space-between", padding: "20px 22px", lineHeight: 1.3 }}>
        {[["Dia", quando], ["Horário", hora(m)], ["Mesa", gente]].map(([a, b]) => <span key={a}><span style={{ display: "block", fontSize: 13, color: "var(--suave)" }}>{a}</span><span style={{ fontSize: 16, fontWeight: 700 }}>{b}</span></span>)}
      </div>
      {(motivo || obs.trim()) && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{[motivo, obs.trim()].filter(Boolean).join(". ")}</p>}
      <p className={s.apoio}>{d.nome} vai confirmar a sua reserva{tel ? " no seu WhatsApp" : ""}.</p>
      <Teste />
      <div style={{ display: "flex", gap: 10 }}>
        {d.endereco && <button type="button" className={s.pilula} style={{ minHeight: 56, borderRadius: 28 }} onClick={() => abrir("rota")}><Ic n="mapa" t={20} />Rota</button>}
        <button type="button" className={s.botaoEscuro} style={{ flex: 1, minHeight: 56, borderRadius: 28 }} onClick={() => ir("")}>Voltar ao início</button>
      </div>
    </div></div>
  );

  return (
    <div className={`${s.tela} ${s.comBarra}`}>
      <Topo />
      <h1 className={s.h1}>Sua <b>mesa</b> está esperando</h1>
      {motivo && <button type="button" className={s.pilula} style={{ alignSelf: "flex-start" }} aria-label={`Tirar ${motivo} da reserva`} onClick={tirarMotivo}>{motivo}<Ic n="fechar" t={16} /></button>}

      <div className={s.card} style={{ display: "flex", alignItems: "center", padding: "12px 12px 12px 22px" }}>
        <span style={{ flex: 1, fontSize: 16, fontWeight: 700 }} aria-live="polite">{gente}</span>
        <button type="button" className={s.redondo} style={{ background: "#f0f0f0", justifyContent: "center" }} aria-label="Menos uma pessoa" disabled={pessoas <= 1} onClick={() => setPessoas((n) => Math.max(1, n - 1))}><Ic n="menos" /></button>
        <button type="button" className={s.redondo} style={{ background: "#f0f0f0", justifyContent: "center", marginLeft: 8 }} aria-label="Mais uma pessoa" disabled={pessoas >= cfg.max_pessoas} onClick={() => setPessoas((n) => Math.min(cfg.max_pessoas, n + 1))}><Ic n="mais" /></button>
      </div>
      {pessoas >= cfg.max_pessoas && d.whatsapp && <a className={s.link} style={{ margin: "-14px 0 -12px 22px" }} href={zap(d, `Olá, eu vim pelo Orbibox da ${d.nome}. Quero uma mesa para mais de ${cfg.max_pessoas} pessoas.`)} target="_blank" rel="noopener noreferrer">Grupo maior? Fale no WhatsApp</a>}

      <div>
        <h2 className={s.h2} style={{ marginBottom: 12 }}>Dia</h2>
        <div className={s.pilulas}>
          {dias.map((x) => {
            const on = !!dia && chave(x) === chave(dia);
            return <button key={chave(x)} type="button" aria-pressed={on} aria-label={`${DIAS[x.getDay()]}, ${x.getDate()} de ${MESES[x.getMonth()]}`} className={`${s.dia} ${on ? s.diaOn : ""}`} onClick={() => { setDia(x); if (m !== null && !livre(x, m)) setM(null); }}><span>{chave(x) === chave(agora) ? "Hoje" : DIAS[x.getDay()]}</span><b>{x.getDate()}</b><span>{MESES[x.getMonth()]}</span></button>;
          })}
        </div>
        {cfg.aviso?.trim() && <p className={s.apoio} style={{ marginTop: 10 }}>{cfg.aviso.trim()}</p>}
      </div>

      {dia && turnos.map((t) => (
        <div key={t.nome}>
          <h2 className={s.h2} style={{ marginBottom: 12 }}>{t.nome}</h2>
          <div className={s.horas}>{t.horas.map((h) => <button key={h} type="button" aria-pressed={m === h} disabled={!livre(dia, h)} className={`${s.hora} ${m === h ? s.roxo : ""}`} onClick={() => setM(h)}>{hora(h)}</button>)}</div>
        </div>
      ))}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 className={s.h2}>Em nome de quem?</h2>
        <label className={s.campo}><span>Nome</span><input ref={contato} value={nome} onChange={(e) => { setNome(e.target.value); setErro(null); }} autoComplete="name" /></label>
        <label className={s.campo}><span>WhatsApp (opcional)</span><input value={tel} onChange={(e) => setTel(mascaraTel(e.target.value))} inputMode="tel" autoComplete="tel-national" placeholder="(11) 90000-0000" /></label>
        <label className={s.campo}><span>Algum pedido? (opcional)</span><textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value.slice(0, 200))} placeholder="Aniversário, cadeirinha..." /></label>
        {erro && <p className={s.erro} role="alert">{erro}</p>}
      </div>

      <div className={s.barra}><span className={s.barraTexto}>{gente}<b>{m === null ? "Escolha o horário" : `${quando}, ${hora(m)}`}</b></span><button type="button" className={s.botaoEscuro} disabled={m === null} onClick={reservar}>Reservar</button></div>
    </div>
  );
}

