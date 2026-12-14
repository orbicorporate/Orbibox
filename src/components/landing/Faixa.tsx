"use client";

import { useRef } from "react";
import { CardVoucher } from "./Cenas";

/** Faixa de cartões de formatos diferentes, com setas, como nas referências. */
export function Faixa() {
  const ref = useRef<HTMLDivElement>(null);
  const rolar = (d: number) => ref.current?.scrollBy({ left: d * 280, behavior: "smooth" });
  const foto = "relative shrink-0 snap-start overflow-hidden rounded-[28px] bg-surface-soft";
  return (
    <div>
      <div ref={ref} className="-mx-5 flex snap-x items-end gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:justify-center lg:overflow-visible lg:px-0">
        <figure className={`${foto} h-[290px] w-[210px]`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b/1792239973642-1em2rp.jpg" alt="Camarão grande ao bafo" loading="lazy" className="h-full w-full object-cover" />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 pb-[60px] pt-14 text-[17px] leading-tight text-white">Cardápio digital</figcaption>
          <span className="absolute left-3 top-3 rounded-full bg-white/80 px-3 py-1.5 text-[11px] text-on-background backdrop-blur-md">Vitrine</span>
          <a href="https://orbibox.app/jardineira-grill" target="_blank" rel="noopener noreferrer" aria-label="Abrir o Orbibox da Jardineira Grill" className="absolute right-3 top-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 ring-2 ring-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b/logo-1792546852685-debkr0.png" alt="Jardineira Grill" loading="lazy" className="h-full w-full object-contain" />
          </a>
          <a href="https://orbibox.app/jardineira-grill" target="_blank" rel="noopener noreferrer" className="absolute inset-x-3 bottom-3 rounded-full bg-white px-3 py-2 text-center text-[12px] text-on-background">orbibox.app/jardineira-grill</a>
        </figure>

        <div className="flex h-[250px] w-[240px] shrink-0 snap-start items-center justify-center p-1">
          <div className="relative w-full">
            <CardVoucher />
            <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E5383B] opacity-70 motion-reduce:animate-none" />
              <span className="relative inline-flex h-4 w-4 rounded-full bg-[#E5383B] ring-2 ring-[#EFEFEE]" />
            </span>
          </div>
        </div>

        <figure className={`${foto} h-[300px] w-[230px]`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/9bf040e8-3ecb-4d2b-b560-e57524cf2510/1790630266976-c67s9t.jpg" alt="Sorvete da Melten" loading="lazy" className="h-full w-full object-cover" />
          <a href="https://orbibox.app/melten-co" target="_blank" rel="noopener noreferrer" aria-label="Abrir o Orbibox da Melten" className="absolute right-3 top-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 ring-2 ring-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/9bf040e8-3ecb-4d2b-b560-e57524cf2510/logo-1791598239291-w08ipd.png" alt="Melten" loading="lazy" className="h-full w-full object-contain" />
          </a>
          <div className="absolute inset-x-3 bottom-3 rounded-[22px] bg-white p-3 text-on-background">
            <p className="text-[13px] leading-tight">Cartão fidelidade</p>
            <div className="mt-2.5 flex items-center justify-between" aria-hidden>
              {[0, 1, 2, 3].map((n) => (
                <span key={n} className="flex h-8 w-8 items-center justify-center rounded-full bg-on-background text-[12px] text-white">✓</span>
              ))}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-soft text-[12px] text-text-secondary">★</span>
            </div>
          </div>
        </figure>

        <div className="flex h-[200px] w-[250px] shrink-0 snap-start flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#5E0B20] via-[#9E1230] to-[#D63A55] p-5 text-white">
          <span className="w-fit rounded-full bg-white px-3 py-1.5 text-[11px] text-on-background">Vouchers</span>
          <p className="text-[18px] leading-snug">Traga o cliente de volta hoje, com uma oferta de quantidade limitada.</p>
        </div>

        <figure className={`${foto} h-[320px] w-[200px] bg-on-background`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/clientes/vidaveg/42-bebida-de-chocolate-700g.jpg" alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-white px-3 py-2 text-center text-[12px] text-on-background">orbibox.app/vidaveg</span>
        </figure>
      </div>
      <div className="mt-6 flex justify-center gap-2 lg:hidden">
        <button onClick={() => rolar(-1)} aria-label="Anterior" className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-white text-on-background active:scale-95">←</button>
        <button onClick={() => rolar(1)} aria-label="Próximo" className="flex h-11 w-11 items-center justify-center rounded-full bg-on-background text-white active:scale-95">→</button>
      </div>
    </div>
  );
}
