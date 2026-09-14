import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Pagina } from "@/components/Layout";
import { BannerCarrossel } from "@/components/BannerCarrossel";
import { ProdutoCard } from "@/components/ProdutoCard";
import { Skeleton } from "@/components/ui/skeleton";
import { listarProdutos, produtosQueryKey } from "@/lib/catalogo";
import { usePedido } from "@/lib/pedido-store";

interface BuscaCatalogo {
  q?: string;
}

export const Route = createFileRoute("/")({
  validateSearch: (entrada: Record<string, unknown>): BuscaCatalogo => {
    const q = typeof entrada["q"] === "string" ? entrada["q"].slice(0, 60) : "";
    return q ? { q } : {};
  },
  head: () => ({
    meta: [
      { title: "Bigioni — Catálogo de atacado de calçados de couro" },
      {
        name: "description",
        content:
          "Catálogo de atacado da Bigioni, fábrica de calçados de couro de Franca/SP. Monte seu pedido por grade de tamanhos e envie ao comercial.",
      },
      { property: "og:title", content: "Bigioni — Catálogo de atacado" },
      {
        property: "og:description",
        content: "Monte seu pedido de atacado de calçados de couro e envie em PDF ao comercial.",
      },
    ],
  }),
  component: CatalogoPage,
});

function CatalogoPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [linha, setLinha] = useState("todas");
  const [cor, setCor] = useState("todas");
  const { paresDoProduto } = usePedido();

  const { data: produtos, isLoading } = useQuery({
    queryKey: produtosQueryKey(),
    queryFn: () => listarProdutos(),
  });

  const cores = useMemo(() => {
    const conjunto = new Set<string>();
    produtos?.forEach((p) => p.cores.forEach((c) => conjunto.add(c.nome)));
    return [...conjunto].sort();
  }, [produtos]);

  const linhas = useMemo(() => {
    const conjunto = new Set<string>();
    produtos?.forEach((p) => p.linha && conjunto.add(p.linha));
    return [...conjunto].sort();
  }, [produtos]);

  const filtrados = useMemo(() => {
    const termo = (q ?? "").trim().toLowerCase();
    return (produtos ?? []).filter((p) => {
      const campos = [p.referencia, p.couro, p.solado, p.linha, ...p.cores.map((c) => c.nome)]
        .join(" ")
        .toLowerCase();
      const casaBusca = !termo || campos.includes(termo);
      const casaLinha = linha === "todas" || p.linha === linha;
      const casaCor = cor === "todas" || p.cores.some((c) => c.nome === cor);
      return casaBusca && casaLinha && casaCor;
    });
  }, [produtos, q, linha, cor]);

  return (
    <Pagina>
      <BannerCarrossel />
      <section className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="sr-only">Catálogo de atacado Bigioni</h1>

        {q ? (
          <div className="mb-6 flex items-center gap-3 text-sm text-muted-foreground">
            <span>
              Resultados para <strong className="text-foreground">{q}</strong>
            </span>
            <button
              type="button"
              onClick={() => void navigate({ search: {} })}
              className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs hover:bg-secondary"
            >
              <X className="h-3 w-3" /> limpar busca
            </button>
          </div>
        ) : null}

        <div className="flex flex-col gap-4">
          {linhas.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLinha("todas")}
                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                  linha === "todas"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary"
                }`}
              >
                Todas as linhas
              </button>
              {linhas.map((nome) => (
                <button
                  key={nome}
                  type="button"
                  onClick={() => setLinha(nome)}
                  className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                    linha === nome
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {nome}
                </button>
              ))}
            </div>
          )}

          {cores.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCor("todas")}
                className={`rounded-full border px-3 py-1 text-xs uppercase tracking-wide transition-colors ${
                  cor === "todas"
                    ? "border-caramelo bg-caramelo/20 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary"
                }`}
              >
                Todas as cores
              </button>
              {cores.map((nome) => (
                <button
                  key={nome}
                  type="button"
                  onClick={() => setCor(nome)}
                  className={`rounded-full border px-3 py-1 text-xs uppercase tracking-wide transition-colors ${
                    cor === nome
                      ? "border-caramelo bg-caramelo/20 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {nome}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {isLoading &&
            Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] w-full rounded-xl" />
            ))}
          {!isLoading &&
            filtrados.map((produto) => (
              <ProdutoCard key={produto.id} produto={produto} pares={paresDoProduto(produto.id)} />
            ))}
        </div>

        {!isLoading && filtrados.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Nenhum produto encontrado com esses filtros.
          </p>
        )}
      </section>
    </Pagina>
  );
}
