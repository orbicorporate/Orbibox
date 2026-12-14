import { Escritorio } from "@/components/landing/Escritorio";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OrbiOrb } from "@/components/orbi/OrbiOrb";
import { getInspirePhotos } from "@/lib/inspirePhotos";
import { PhoneDemo } from "@/components/landing/PhoneDemo";
import { Mural } from "@/components/landing/Mural";
import { OrbiChatDemo } from "@/components/landing/OrbiChatDemo";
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
    <main className="relative overflow-x-clip bg-background-main">
      {/* Herói: cartão grande com tipografia enorme e o celular de verdade */}
      <section className="relative mx-2 mt-2 overflow-hidden rounded-[36px] sm:mx-3">
        <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#C9BBFF] via-[#A9D3FF] to-[#A6EFD2]" />
        <div aria-hidden className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-white/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 left-1/4 h-[360px] w-[360px] rounded-full bg-[#9DEBCB]/60 blur-3xl" />

        <header className="relative flex items-center justify-between px-4 pt-4 sm:px-6 sm:pt-5">
          <span className="flex min-h-[44px] items-center rounded-full bg-white/70 px-5 font-[family-name:var(--font-manrope)] text-[16px] backdrop-blur-md">Orbibox</span>
          <nav className="flex items-center gap-2">
            <Link href="/apresentacao" className="hidden min-h-[44px] items-center rounded-full bg-white/60 px-5 text-[14px] text-on-background backdrop-blur-md sm:flex">Como funciona</Link>
            <Link href="/login" className="flex min-h-[44px] items-center rounded-full bg-on-background px-5 text-[14px] text-white">Entrar</Link>
          </nav>
        </header>

        <div className="relative grid items-center gap-6 px-5 pb-12 pt-10 sm:px-8 lg:grid-cols-[1.25fr_0.75fr] lg:pb-16 lg:pt-14">
          <div className="text-center lg:text-left">
            <h1 className="font-[family-name:var(--font-manrope)] text-[44px] font-normal leading-[0.98] tracking-[-0.045em] sm:text-[72px] xl:text-[104px]">
              Sua marca com <span className="text-on-background/35">inteligência</span> própria.
            </h1>
            <div className="mt-8 flex flex-col items-center gap-6 lg:items-start">
              <p className="max-w-[420px] text-[17px] leading-relaxed text-on-background/75 lg:text-[18px]">
                Mande seu site ou Instagram. Em 1 minuto a Orbi monta sua vitrine, responde seus clientes e cria ofertas. Tudo em um link só.
              </p>
              <div className="flex flex-col items-center gap-2 sm:flex-row">
                <Link href={cadastro} className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-on-background px-8 text-[16px] text-white shadow-[0_16px_38px_-16px_rgba(17,19,24,0.6)] transition-transform active:scale-[0.98]">
                  Criar meu Orbibox grátis ✦
                </Link>
                <Link href="/apresentacao" className="inline-flex min-h-[56px] items-center justify-center rounded-full px-5 text-[15px] text-on-background/75 underline underline-offset-4">Ver como funciona</Link>
              </div>
            </div>
            <p className="mt-4 text-[13.5px] text-on-background/60">7 dias grátis. Sem cartão.</p>
          </div>
          <div className="relative flex justify-center">
            <PhoneDemo />
            <span className="lp-float absolute -left-1 top-10 hidden items-center gap-2 rounded-full bg-white/75 px-4 py-2 text-[13px] backdrop-blur-md sm:flex lg:-left-10">Orbi respondendo agora</span>
            <span className="lp-float absolute -right-1 bottom-24 hidden items-center gap-2 rounded-full bg-white/75 px-4 py-2 text-[13px] backdrop-blur-md sm:flex lg:-right-6" style={{ animationDelay: "1.2s" }}>Voucher pegou!</span>
          </div>
        </div>
      </section>

      {/* Apresentação das funções */}
      <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-20">
        <Reveal>
          <span className="block text-center text-[14px] text-text-secondary">funções<sup className="ml-0.5 text-[9px]">[1]</sup></span>
          <h2 className="mx-auto mt-6 max-w-4xl text-center font-[family-name:var(--font-manrope)] text-[36px] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[64px]">
            Seus clientes encontram, perguntam e voltam. <span className="text-on-background/35">Tudo em um link.</span>
          </h2>
        </Reveal>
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
      <section className="relative mx-auto max-w-6xl px-5 pb-24">
        <Reveal>
          <span className="text-[14px] text-text-secondary">funções<sup className="ml-0.5 text-[9px]">[2]</sup></span>
          <h2 className="mt-4 font-[family-name:var(--font-manrope)] text-[32px] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[52px]">O que o Orbibox faz pelo seu negócio.</h2>
        </Reveal>
        <Reveal delay={100} className="mt-8"><SkillsAbas /></Reveal>
      </section>

      {/* Funções ao redor do app */}
      <section className="relative mx-auto max-w-6xl px-5 pb-24">
        <Reveal>
          <span className="block text-center text-[14px] text-text-secondary">seu app<sup className="ml-0.5 text-[9px]">[3]</sup></span>
          <h2 className="mx-auto mt-4 text-center font-[family-name:var(--font-manrope)] text-[34px] font-normal leading-[1.05] tracking-[-0.035em] sm:text-[60px]">
            Sua marca <span className="text-on-background/35">no bolso</span> do cliente.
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
      <section className="relative mx-auto max-w-6xl px-5 pb-16">
        <Reveal>
          <div className="relative overflow-hidden rounded-[40px] px-6 py-16 text-center">
            <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#C9BBFF] via-[#A9D3FF] to-[#A6EFD2] opacity-80" />
            <div className="relative flex flex-col items-center">
              <OrbiOrb size={72} className="mb-6" />
              <h2 className="max-w-xl font-[family-name:var(--font-manrope)] text-[32px] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[48px]">Pronto para ter o seu Orbibox?</h2>
              <Link href={cadastro} className="mt-8 inline-flex min-h-[56px] items-center justify-center rounded-full bg-on-background px-8 text-[16px] font-medium text-white transition-transform active:scale-[0.98]">Criar meu Orbibox grátis ✦</Link>
              <p className="mt-3 text-[13.5px] text-on-background/70">Uma vitrine, uma Orbi, um link. 7 dias grátis, sem cartão.</p>
            </div>
          </div>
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
