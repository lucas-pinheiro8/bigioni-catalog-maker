import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Pagina } from "@/components/Layout";
import { ProdutoCard } from "@/components/ProdutoCard";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { listarProdutos, produtosQueryKey } from "@/lib/catalogo";
import { usePedido } from "@/lib/pedido-store";

export const Route = createFileRoute("/")({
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

const CATEGORIAS = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "masculino", rotulo: "Masculino" },
  { valor: "feminino", rotulo: "Feminino" },
  { valor: "infantil", rotulo: "Infantil" },
];

function CatalogoPage() {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("todos");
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

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (produtos ?? []).filter((p) => {
      const casaBusca =
        !termo || p.referencia.toLowerCase().includes(termo) || p.nome.toLowerCase().includes(termo);
      const casaCategoria = categoria === "todos" || p.categoria === categoria;
      const casaCor = cor === "todas" || p.cores.some((c) => c.nome === cor);
      return casaBusca && casaCategoria && casaCor;
    });
  }, [produtos, busca, categoria, cor]);

  return (
    <Pagina>
      <section className="border-b border-border bg-secondary/40">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
            Franca / SP · desde a matéria-prima ao acabamento
          </p>
          <h1 className="mt-3 max-w-2xl font-serif text-3xl leading-tight text-foreground sm:text-5xl">
            Calçados de couro legítimo para o seu ponto de venda
          </h1>
          <p className="mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
            Catálogo de atacado exclusivo para lojistas. Escolha os modelos, monte a grade de
            tamanhos e gere o pedido em PDF para enviar ao nosso comercial.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col gap-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por referência ou modelo"
              className="h-11 bg-card pl-9"
              maxLength={60}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((item) => (
              <button
                key={item.valor}
                type="button"
                onClick={() => setCategoria(item.valor)}
                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                  categoria === item.valor
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary"
                }`}
              >
                {item.rotulo}
              </button>
            ))}
          </div>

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
