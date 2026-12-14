import { Escritorio } from "@/components/landing/Escritorio";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getInspirePhotos } from "@/lib/inspirePhotos";
import { PhoneDemo } from "@/components/landing/PhoneDemo";
import { Mural } from "@/components/landing/Mural";
import { OrbiChatDemo } from "@/components/landing/OrbiChatDemo";
import { Faixa } from "@/components/landing/Faixa";
import { Reveal } from "@/components/landing/Reveal";
import { SkillsAbas, SkillsOrbita } from "@/components/landing/Skills";
import { TEMAS_LANDING, type InspireLanding } from "@/components/landing/temas";

const PASSOS = [
  { n: "1", titulo: "Mande seu site ou Instagram", texto: "É só isso. Sem formulário longo.", visual: "campo" },
  { n: "2", titulo: "A Orbi monta tudo", texto: "Cores, produtos, jeito de falar e a primeira oferta. Tudo em menos de um minuto.", visual: "cores" },
  { n: "3", titulo: "Divulgue e acompanhe", texto: "Coloque o link na bio, instale o app no celular e veja o que traz resultado.", visual: "link" },
];

export default async function LandingPage({ searchParams }: { searchParams: Promise<{ code?: string; de?: string }> }) {
  // Se o Supabase mandar o link de confirmação pra raiz do site (Site URL),
  // encaminha pro callback que finaliza o login.
  const { code, de } = await searchParams;
  // Quem chegou pelo convite de uma marca mantém a origem até o cadastro.
  const cadastro = de ? `/signup?de=${encodeURIComponent(de.slice(0, 60))}` : "/signup";
  if (code) redirect(`/auth/callback?code=${encodeURIComponent(code)}`);

  let inspire: InspireLanding = {};
  try {
    const tudo = await getInspirePhotos();
    for (const t of TEMAS_LANDING) if (tudo[t.id]) inspire[t.id] = { photos: tudo[t.id].photos, titleStyle: tudo[t.id].titleStyle };
  } catch {
    inspire = {};
  }

  return (
    <main className="relative overflow-x-clip bg-[#EFEFEE]">
      {/* Herói: foto grande, título centralizado e pílulas flutuantes */}
      <section className="relative mx-2 mt-2 flex min-h-[620px] flex-col overflow-hidden rounded-[32px] text-white sm:mx-3 lg:min-h-[720px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/clientes/bernamoema/acompanhamentos/batata-gratinada-500g.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/55" />

        <header className="relative flex items-center justify-between gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
          <span className="flex min-h-[44px] items-center rounded-full bg-white px-5 font-[family-name:var(--font-manrope)] text-[15px] text-on-background">Orbibox</span>
          <span className="hidden min-h-[44px] items-center rounded-full bg-white/85 px-5 text-[13px] text-on-background sm:flex">orbibox.app/suamarca</span>
          <nav className="flex items-center gap-2">
            <Link href="/apresentacao" className="hidden min-h-[44px] items-center rounded-full bg-white/85 px-5 text-[14px] text-on-background sm:flex">Como funciona</Link>
            <Link href="/login" className="flex min-h-[44px] items-center rounded-full bg-white px-5 text-[14px] text-on-background">Entrar</Link>
          </nav>
        </header>

        <div className="relative flex flex-1 flex-col items-center justify-center px-5 py-16 text-center">
          <h1 className="max-w-4xl font-[family-name:var(--font-manrope)] text-[44px] font-normal leading-[1.02] tracking-[-0.04em] sm:text-[80px]">
            Sua marca com <span aria-hidden className="mx-1 text-white/70">•</span> inteligência própria.
          </h1>
          <p className="mt-5 max-w-[460px] text-[16px] leading-relaxed text-white/90 sm:text-[18px]">
            Mande seu site ou Instagram. Em 1 minuto a Orbi monta sua vitrine, responde seus clientes e cria ofertas.
          </p>
          <Link href={cadastro} className="mt-8 inline-flex min-h-[56px] items-center gap-3 rounded-full bg-white/25 py-1.5 pl-7 pr-1.5 text-[16px] backdrop-blur-md transition-transform active:scale-[0.98]">
            Criar meu Orbibox grátis
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-on-background" aria-hidden>→</span>
          </Link>
          <p className="mt-4 text-[13px] text-white/80">7 dias grátis. Sem cartão.</p>
        </div>

        <div className="relative flex items-end justify-between gap-3 p-3 sm:p-5">
          <div className="flex max-w-[300px] items-center gap-2 rounded-[24px] bg-white p-2 pr-4 text-on-background">
            <span className="flex items-center gap-1.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-black/10"><span className="orbi-gradient h-6 w-6 rounded-full" aria-hidden /></span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-black/10 text-[15px]" aria-hidden>✦</span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-on-background text-white" aria-hidden>↓</span>
            </span>
            <span className="text-[11px] leading-snug text-text-secondary">Orbibox no celular do seu cliente, como um app.</span>
          </div>
          <span className="hidden items-center rounded-full bg-white px-5 py-3 text-[13px] text-on-background sm:flex">orbibox.app</span>
        </div>
      </section>

      {/* Apresentação */}
      <section className="relative mx-auto max-w-6xl px-5 pb-10 pt-24">
        <Reveal>
          <span className="block text-[14px] text-text-secondary">sobre<sup className="ml-0.5 text-[9px]">[1]</sup></span>
          <h2 className="mx-auto mt-8 max-w-3xl text-center font-[family-name:var(--font-manrope)] text-[40px] font-normal leading-[1.05] tracking-[-0.04em] sm:text-[72px]">
            Não improvise <span className="mx-0.5 inline-flex h-[1.05em] w-[1.5em] translate-y-[0.14em] items-center justify-center rounded-full bg-white align-baseline ring-1 ring-black/[0.05]"><span className="orbi-gradient h-[0.62em] w-[0.62em] rounded-full" aria-hidden /></span> a sua marca!
          </h2>
          <p className="mx-auto mt-6 max-w-[420px] text-center text-[16px] leading-relaxed text-text-secondary">
            Seus clientes encontram, perguntam e voltam. Vitrine, atendimento e ofertas em um link só.
          </p>
          <div className="mt-8 flex justify-center">
            <a href="#funcoes" className="inline-flex min-h-[52px] items-center gap-3 rounded-full bg-white py-1.5 pl-6 pr-1.5 text-[15px] ring-1 ring-black/[0.05]">
              Explorar funções
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-on-background text-white" aria-hidden>→</span>
            </a>
          </div>
        </Reveal>
        <Reveal delay={120} className="mt-16"><Faixa /></Reveal>
      </section>

      {/* O app de verdade */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-24 lg:grid-cols-[1fr_auto] lg:gap-20">
        <Reveal>
          <span className="text-[14px] text-text-secondary">na prática<sup className="ml-0.5 text-[9px]">[2]</sup></span>
          <h2 className="mt-4 max-w-xl font-[family-name:var(--font-manrope)] text-[34px] font-normal leading-[1.05] tracking-[-0.04em] sm:text-[56px]">
            Veja uma marca <span className="text-on-background/35">de verdade</span> no Orbibox.
          </h2>
          <p className="mt-5 max-w-[420px] text-[16px] leading-relaxed text-text-secondary">Toque nas marcas e role a tela. É assim que o seu cliente vai ver o seu negócio.</p>
          <Link href={cadastro} className="mt-8 inline-flex min-h-[52px] items-center gap-3 rounded-full bg-white py-1.5 pl-6 pr-1.5 text-[15px] ring-1 ring-black/[0.05]">
            Criar o meu
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-on-background text-white" aria-hidden>→</span>
          </Link>
        </Reveal>
        <Reveal delay={120} className="flex justify-center"><PhoneDemo /></Reveal>
      </section>

      {/* Mural de vitrines */}
      <section className="relative pb-24">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-10 bottom-10 -z-0 bg-gradient-to-b from-transparent via-[#E6E0FF]/60 to-transparent" />
        <Reveal>
          <div className="relative mx-auto max-w-3xl px-5 text-center">
            <h2 className="font-[family-name:var(--font-manrope)] text-[32px] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[52px]">Uma vitrine com a cara de cada negócio.</h2>
            <p className="mx-auto mt-3 max-w-[480px] text-[16px] text-text-secondary">Restaurante, moda, joias, doces, academia. Escolha uma inspiração e a Orbi adapta com as suas cores e os seus produtos.</p>
          </div>
        </Reveal>
        <Reveal delay={120} className="mt-10"><Mural inspire={inspire} /></Reveal>
      </section>

      {/* Funções em abas */}
      <section id="funcoes" className="relative mx-auto max-w-6xl scroll-mt-6 px-5 pb-24">
        <Reveal>
          <span className="text-[14px] text-text-secondary">serviços<sup className="ml-0.5 text-[9px]">[3]</sup></span>
          <h2 className="mt-4 font-[family-name:var(--font-manrope)] text-[32px] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[52px]">O que o Orbibox faz pelo seu negócio.</h2>
        </Reveal>
        <Reveal delay={100} className="mt-8"><SkillsAbas /></Reveal>
      </section>

      {/* Funções ao redor do app */}
      <section className="relative mx-auto max-w-6xl px-5 pb-24">
        <Reveal>
          <span className="block text-center text-[14px] text-text-secondary">seu app<sup className="ml-0.5 text-[9px]">[4]</sup></span>
          <h2 className="mx-auto mt-4 text-center font-[family-name:var(--font-manrope)] text-[34px] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[60px]">
            Sua marca no <span className="mx-0.5 inline-flex h-[1.05em] w-[1.5em] translate-y-[0.14em] items-center justify-center rounded-full bg-white align-baseline text-[0.5em] ring-1 ring-black/[0.05]" aria-hidden>↓</span> bolso do cliente.
          </h2>
        </Reveal>
        <Reveal delay={100} className="mt-12"><SkillsOrbita /></Reveal>
      </section>

      {/* Como começa */}
      <section className="relative mx-auto max-w-6xl px-5 pb-24">
        <Reveal>
          <h2 className="text-center font-[family-name:var(--font-manrope)] text-[30px] font-medium tracking-[-0.025em] sm:text-[42px]">Pronto em menos de um minuto</h2>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {PASSOS.map((p, n) => (
            <Reveal key={p.n} delay={n * 120}>
              <div className="h-full rounded-[30px] bg-surface-white p-6 ring-1 ring-black/[0.05]">
                <div className="flex h-[96px] items-center justify-center rounded-[22px] bg-surface-soft px-4">
                  {p.visual === "campo" && (
                    <div className="flex w-full items-center rounded-full bg-surface-white px-4 py-3 text-[14px] text-text-secondary ring-1 ring-black/[0.06]">
                      <span className="truncate">instagram.com/suamarca</span><span className="lp-caret ml-0.5 inline-block h-4 w-px bg-on-background" aria-hidden />
                    </div>
                  )}
                  {p.visual === "cores" && (
                    <div className="flex items-center gap-2.5" aria-hidden>
                      {["#B7F34A", "#9A3B2E", "#B8860B", "#2E3A4A", "#B76E79"].map((c) => <span key={c} className="h-8 w-8 rounded-full ring-2 ring-white" style={{ background: c }} />)}
                    </div>
                  )}
                  {p.visual === "link" && (
                    <div className="flex w-full items-center justify-between rounded-full bg-surface-white px-4 py-3 text-[14px] ring-1 ring-black/[0.06]">
                      <span className="truncate text-text-secondary">orbibox.app/<span className="text-on-background">suamarca</span></span>
                      <span className="orbi-gradient ml-2 rounded-full px-3 py-1 text-[12px]">Copiar</span>
                    </div>
                  )}
                </div>
                <span className="orbi-gradient mt-6 flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-medium text-on-background">{p.n}</span>
                <h3 className="mt-3 text-[18px] font-medium">{p.titulo}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-text-secondary">{p.texto}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* A Orbi conversando */}
      <section className="relative mx-auto max-w-6xl px-5 pb-24">
        <div className="grid items-center gap-12 rounded-[40px] bg-[#111318] px-6 py-14 text-white sm:px-12 lg:grid-cols-2">
          <Reveal>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50">Atendimento 24h</p>
            <h2 className="mt-3 font-[family-name:var(--font-manrope)] text-[30px] font-medium leading-[1.1] tracking-[-0.025em] sm:text-[40px]">Enquanto você trabalha, a Orbi atende.</h2>
            <p className="mt-4 max-w-[440px] text-[16px] leading-relaxed text-white/70">Ela conhece seus produtos, preços e horários. Responde na hora e, quando alguém se interessa, o contato chega para você.</p>
            <Link href={cadastro} className="orbi-gradient mt-8 inline-flex min-h-[52px] items-center justify-center rounded-full px-7 text-[15px] font-medium text-on-background active:scale-[0.98]">Quero a Orbi no meu negócio ✦</Link>
          </Reveal>
          <Reveal delay={150} className="flex justify-center lg:justify-end"><OrbiChatDemo /></Reveal>
        </div>
      </section>

      {/* Chamada final */}
      <section className="relative mx-auto max-w-6xl px-5 pb-20 pt-4">
        <Reveal>
          <h2 className="mx-auto max-w-3xl text-center font-[family-name:var(--font-manrope)] text-[40px] font-normal leading-[1.05] tracking-[-0.04em] sm:text-[72px]">
            Pronto para ter o seu <span className="mx-0.5 inline-flex h-[1.05em] w-[1.9em] translate-y-[0.14em] items-center justify-center overflow-hidden rounded-full bg-white align-baseline ring-1 ring-black/[0.05]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/clientes/papinhas/moqueca-de-peixe-com-batata-corada.jpg" alt="" className="h-full w-full object-cover" /></span> Orbibox?
          </h2>
          <div className="mx-auto mt-10 flex max-w-[460px] items-center justify-between border-b border-on-background/50 pb-3">
            <Link href={cadastro} className="text-[16px] text-on-background">Criar meu Orbibox grátis</Link>
            <Link href={cadastro} aria-label="Criar conta" className="flex h-11 w-11 items-center justify-center rounded-full bg-on-background text-white">→</Link>
          </div>
          <p className="mt-4 text-center text-[13.5px] text-text-tertiary">Uma vitrine, uma Orbi, um link. 7 dias grátis, sem cartão.</p>
        </Reveal>
      </section>

      <Escritorio />

      <footer className="relative mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 pb-10 text-[13.5px] text-text-tertiary sm:flex-row">
        <span>Orbibox, um produto Nume.</span>
        <nav className="flex items-center gap-1">
          <Link href="/apresentacao" className="flex min-h-[44px] items-center px-3 hover:text-on-background">Como funciona</Link>
          <Link href="/login" className="flex min-h-[44px] items-center px-3 hover:text-on-background">Entrar</Link>
          <Link href={cadastro} className="flex min-h-[44px] items-center px-3 hover:text-on-background">Criar conta</Link>
        </nav>
      </footer>
    </main>
  );
}
