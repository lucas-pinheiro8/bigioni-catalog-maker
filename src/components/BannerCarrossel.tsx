import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { bannersQueryKey, listarBanners, type Banner } from "@/lib/banners";

const INTERVALO_MS = 5000;

/**
 * Carrossel de destaques.
 * - A altura acompanha a proporção real da imagem (nada de faixas pretas nem cortes).
 * - Se o banner tiver versão para celular, ela é usada em telas até 640 px.
 */
export function BannerCarrossel() {
  const { data: banners } = useQuery({
    queryKey: bannersQueryKey(),
    queryFn: () => listarBanners(),
    staleTime: 60_000,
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
    <section aria-label="Destaques" className="relative w-full overflow-hidden bg-[#0b0b0b]">
      {/* O primeiro banner fica no fluxo normal e define a altura; os demais se sobrepõem. */}
      <div className="relative w-full">
        {banners.map((banner, indice) => (
          <ImagemBanner
            key={banner.id}
            banner={banner}
            prioridade={indice === 0}
            visivel={indice === atual}
            base={indice === 0}
          />
        ))}
      </div>

      {total > 1 ? (
        <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1 sm:bottom-3">
          {banners.map((banner, indice) => (
            <button
              key={banner.id}
              type="button"
              aria-label={`Ir para o destaque ${indice + 1}`}
              aria-current={indice === atual}
              onClick={() => setAtual(indice)}
              className="flex h-6 w-6 items-center justify-center"
            >
              <span
                className={`block h-2 w-2 rounded-full border border-white/70 transition-colors sm:h-2.5 sm:w-2.5 ${
                  indice === atual ? "bg-white" : "bg-white/30"
                }`}
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ImagemBanner({
  banner,
  prioridade,
  visivel,
  base,
}: {
  banner: Banner;
  prioridade: boolean;
  visivel: boolean;
  base: boolean;
}) {
  const posicao = base ? "relative block" : "absolute inset-0 block";
  return (
    <picture
      className={`${posicao} transition-opacity duration-700 ${visivel ? "opacity-100" : "opacity-0"}`}
    >
      {banner.url_mobile ? <source media="(max-width: 640px)" srcSet={banner.url_mobile} /> : null}
      <img
        src={banner.url}
        alt=""
        loading={prioridade ? "eager" : "lazy"}
        fetchPriority={prioridade ? "high" : "auto"}
        decoding="async"
        className={base ? "block h-auto w-full" : "block h-full w-full object-cover"}
      />
    </picture>
  );
}
