
/** Duas fileiras passando em sentidos opostos, só com fotos reais de comida e bebida de marcas que usam o Orbibox. */
const CARDS = [
  { chip: "Jardineira Grill", titulo: "Rodízio", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b/1791454523691-dhp6d5.jpg" },
  { chip: "Vida Veg", titulo: "Queijoveg muçarela", url: "/clientes/vidaveg/03-queijoveg-mucarela-de-castanha-de-caju-300g.jpg" },
  { chip: "PB&Cia", titulo: "Coxinha de camarão", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/8ded5a0e-806c-4377-bb61-620267e24d37/pbecia-19-coxinha-de-camarao.jpg" },
  { chip: "Melten", titulo: "Fondue chocolate ao leite", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/9bf040e8-3ecb-4d2b-b560-e57524cf2510/1790437081546-wsctel.jpg" },
  { chip: "Vabene", titulo: "Ganache chocolate ao leite", url: "/catalogo-vabene/ganache-01.webp" },
  { chip: "Dias D'Ávila", titulo: "Água 500 ml sem gás", url: "/clientes/dias-davila/500ml-sem-gas.webp" },
  { chip: "Vila Garden", titulo: "Frutos do mar", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/7b054082-f3e2-4bcf-8766-91b1a57fb5ec/ig-1793387364905-v3itos.jpg" },
  { chip: "Jardineira Grill", titulo: "Sobremesas", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b/1791512707627-cl98ar.jpg" },
  { chip: "Vida Veg", titulo: "Homus tradicional", url: "/clientes/vidaveg/20-homus-tradicional-100g.jpg" },
  { chip: "PB&Cia", titulo: "Pão de batata 4 queijos", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/8ded5a0e-806c-4377-bb61-620267e24d37/pbecia-02-pao-de-batata-4-queijos.jpg" },
  { chip: "Melten", titulo: "Açaí", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/9bf040e8-3ecb-4d2b-b560-e57524cf2510/1790524211599-1pbfhu.jpg" },
  { chip: "Vila Garden", titulo: "Massas e especialidades", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/7b054082-f3e2-4bcf-8766-91b1a57fb5ec/1793736161700-m00sbz.webp" },
  { chip: "Jardineira Grill", titulo: "Drinks com frutas da estação", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b/1793910316509-55v7f1.jpg" },
  { chip: "Vida Veg", titulo: "Grego Veg", url: "/clientes/vidaveg/29-gregoveg-tradicional-150g.jpg" },
  { chip: "PB&Cia", titulo: "Quiche de espinafre", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/8ded5a0e-806c-4377-bb61-620267e24d37/pbecia-48-quiche-de-espinafre-com-creme-de-ricota.jpg" },
  { chip: "Melten", titulo: "Petit gâteau", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/9bf040e8-3ecb-4d2b-b560-e57524cf2510/1792115953021-uf0xnj.jpg" },
  { chip: "Dias D'Ávila", titulo: "Água 1,5 L sem gás", url: "/clientes/dias-davila/1500ml-sem-gas.webp" },
  { chip: "Vila Garden", titulo: "Carnes e churrasco", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/7b054082-f3e2-4bcf-8766-91b1a57fb5ec/1793395561641-prr383.webp" },
  { chip: "Vabene", titulo: "Ball Mega crocante", url: "/catalogo-vabene/ball-01.webp" },
  { chip: "Jardineira Grill", titulo: "Ceia de Natal", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b/1792547318424-72b5dx.jpg" },
  { chip: "Vida Veg", titulo: "Shake VegProtein", url: "/clientes/vidaveg/51-shake-vegprotein-chocolate-250ml.jpg" },
  { chip: "PB&Cia", titulo: "Mini churros doce de leite", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/8ded5a0e-806c-4377-bb61-620267e24d37/pbecia-50-mini-churros-doce-de-leite.jpg" },
  { chip: "Melten", titulo: "Milk-shake", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/9bf040e8-3ecb-4d2b-b560-e57524cf2510/1792115948797-3y95nk.jpg" },
  { chip: "Vila Garden", titulo: "Saladas", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/7b054082-f3e2-4bcf-8766-91b1a57fb5ec/1793726891327-9fh2mf.webp" },
  { chip: "Dias D'Ávila", titulo: "Água 500 ml com gás", url: "/clientes/dias-davila/500ml-com-gas.webp" },
  { chip: "Jardineira Grill", titulo: "Buffet", url: "https://bzuajbbwueptvkngtsoy.supabase.co/storage/v1/object/public/box-images/b2cf5a8d-fac5-4bb2-a9d0-d1443078aa0b/1791454557676-rk8pst.jpg" },
];

export function Mural() {
  const cards = CARDS;
  const meio = Math.ceil(cards.length / 2);
  const fileiras = [cards.slice(0, meio), cards.slice(meio)];
  return (
    <div className="relative space-y-4 overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      {fileiras.map((f, n) => (
        <div key={n} className="group flex w-max gap-4" style={{ animation: `lpMarquee ${70 + n * 14}s linear infinite ${n ? "reverse" : "normal"}` }}>
          {[...f, ...f].map((c, k) => (
            <figure key={k} className="relative h-[210px] w-[160px] shrink-0 overflow-hidden rounded-[22px] bg-surface-soft shadow-[0_10px_30px_-14px_rgba(17,19,24,0.35)] motion-reduce:transition-none sm:h-[250px] sm:w-[190px]" aria-hidden={k >= f.length}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.url} alt={k < f.length ? c.titulo : ""} loading="lazy" className="h-full w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10 text-white">
                <span className="block text-[10px] uppercase tracking-[0.14em] text-white/70">{c.chip}</span>
                <span className="block truncate text-[13px]">{c.titulo}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      ))}
    </div>
  );
}
