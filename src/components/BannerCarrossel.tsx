import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { bannersQueryKey, listarBanners } from "@/lib/banners";

const INTERVALO_MS = 5000;

export function BannerCarrossel() {
  const { data: banners } = useQuery({
    queryKey: bannersQueryKey(),
    queryFn: () => listarBanners(),
  });

  const [atual, setAtual] = useState(0);
  const total = banners?.length ?? 0;

  useEffect(() => {
    if (total < 2) return;
    const id = window.setInterval(() => setAtual((i) => (i + 1) % total), INTERVALO_MS);
    return () => window.clearInterval(id);
  }, [total]);

  useEffect(() => {
    if (atual >= total) setAtual(0);
  }, [atual, total]);

  if (!banners || total === 0) return null;

  return (
    <section
      aria-label="Destaques"
      className="relative w-full overflow-hidden bg-[#0b0b0b]"
    >
      <div className="relative aspect-[16/7] max-h-[46vh] w-full sm:aspect-[21/7] lg:aspect-[1900/440]">
        {banners.map((banner, indice) => (
          <img
            key={banner.id}
            src={banner.url}
            alt=""
            loading={indice === 0 ? "eager" : "lazy"}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
              indice === atual ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
      </div>

      {total > 1 ? (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
          {banners.map((banner, indice) => (
            <button
              key={banner.id}
              type="button"
              aria-label={`Ir para o destaque ${indice + 1}`}
              aria-current={indice === atual}
              onClick={() => setAtual(indice)}
              className={`h-2.5 w-2.5 rounded-full border border-white/70 transition-colors ${
                indice === atual ? "bg-white" : "bg-white/30"
              }`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
