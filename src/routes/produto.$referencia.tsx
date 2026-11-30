import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { toast } from "sonner";
import { Pagina } from "@/components/Layout";
import { GradeTamanhos } from "@/components/GradeTamanhos";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { buscarProduto } from "@/lib/catalogo";
import { moeda } from "@/lib/formato";
import { usePedido } from "@/lib/pedido-store";

export const Route = createFileRoute("/produto/$referencia")({
  head: ({ params }) => ({
    meta: [
      { title: `Ref. ${params.referencia} — Catálogo Bigioni` },
      {
        name: "description",
        content: `Detalhes, cores e grade de tamanhos da referência ${params.referencia} do catálogo de atacado Bigioni.`,
      },
      { property: "og:title", content: `Ref. ${params.referencia} — Bigioni` },
      {
        property: "og:description",
        content: "Monte a grade de tamanhos deste modelo e adicione ao seu pedido de atacado.",
      },
    ],
  }),
  component: ProdutoPage,
});

function ProdutoPage() {
  const { referencia } = Route.useParams();
  const navigate = useNavigate();
  const { adicionarItem } = usePedido();
  const [corSelecionada, setCorSelecionada] = useState<string | null>(null);
  const [fotoAtiva, setFotoAtiva] = useState(0);
  const [quantidades, setQuantidades] = useState<Record<string, number>>({});

  const { data: produto, isLoading } = useQuery({
    queryKey: ["produto", referencia],
    queryFn: () => buscarProduto(referencia),
  });

  const cor = useMemo(() => {
    if (!produto) return null;
    return produto.cores.find((c) => c.nome === corSelecionada) ?? produto.cores[0] ?? null;
  }, [produto, corSelecionada]);

  const totalPares = Object.values(quantidades).reduce((s, q) => s + q, 0);
  const totalValor = totalPares * (produto?.preco ?? 0);

  if (isLoading) {
    return (
      <Pagina>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </Pagina>
    );
  }

  if (!produto) {
    return (
      <Pagina>
        <div className="mx-auto max-w-6xl px-4 py-24 text-center">
          <h1 className="font-serif text-2xl">Produto não encontrado</h1>
          <Link to="/" className="mt-4 inline-block text-sm underline">
            Voltar ao catálogo
          </Link>
        </div>
      </Pagina>
    );
  }

  const fotos = cor?.fotos ?? [];

  const adicionar = (irParaPedido: boolean) => {
    if (totalPares === 0) {
      // Sem quantidade: só bloqueia a inclusão. Ver o pedido existente continua liberado.
      if (irParaPedido) {
        void navigate({ to: "/pedido" });
        return;
      }
      toast.error("Informe a quantidade de pares em pelo menos um tamanho.");
      return;
    }
    adicionarItem({
      chave: `${produto.id}:${cor?.nome ?? "UNICA"}`,
      produtoId: produto.id,
      referencia: produto.referencia,
      linha: produto.linha,
      couro: produto.couro,
      solado: produto.solado,
      preco: produto.preco,
      cor: cor?.nome ?? "ÚNICA",
      foto: fotos[0]?.url ?? null,
      tamanhoMin: produto.tamanho_min,
      tamanhoMax: produto.tamanho_max,
      quantidades,
    });
    setQuantidades({});
    toast.success(
      `${totalPares} ${totalPares === 1 ? "par adicionado" : "pares adicionados"} ao pedido.`,
    );
    if (irParaPedido) navigate({ to: "/pedido" });
  };

  return (
    <Pagina>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao catálogo
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            <div className="aspect-square overflow-hidden rounded-xl border border-border bg-secondary">
              {fotos[fotoAtiva] ? (
                <img
                  src={fotos[fotoAtiva]!.url}
                  alt={`Referência ${produto.referencia} na cor ${cor?.nome ?? ""}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Sem foto
                </div>
              )}
            </div>
            {fotos.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {fotos.map((foto, indice) => (
                  <button
                    key={foto.id}
                    type="button"
                    onClick={() => setFotoAtiva(indice)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border ${
                      indice === fotoAtiva ? "border-caramelo" : "border-border"
                    }`}
                  >
                    <img src={foto.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="tabular text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Ref. {produto.referencia}
            </p>
            <h1 className="mt-2 font-serif text-3xl text-foreground sm:text-4xl">
              Ref. {produto.referencia}
            </h1>
            <p className="tabular mt-3 text-2xl font-semibold text-primary">
              {moeda(produto.preco)}
              <span className="ml-1 text-sm font-normal text-muted-foreground">por par</span>
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Couro</dt>
                <dd className="text-foreground">{produto.couro || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Solado</dt>
                <dd className="text-foreground">{produto.solado || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Numeração</dt>
                <dd className="tabular text-foreground">
                  {produto.tamanho_min} ao {produto.tamanho_max}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Linha</dt>
                <dd className="text-foreground">{produto.linha || "—"}</dd>
              </div>
            </dl>

            {produto.cores.length > 0 && (
              <div className="mt-6">
                <p className="text-sm font-medium text-foreground">Cor</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {produto.cores.map((opcao) => (
                    <button
                      key={opcao.id}
                      type="button"
                      onClick={() => {
                        setCorSelecionada(opcao.nome);
                        setFotoAtiva(0);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm uppercase tracking-wide transition-colors ${
                        cor?.nome === opcao.nome
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      {cor?.nome === opcao.nome && <Check className="h-3.5 w-3.5" />}
                      {opcao.nome}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-medium text-foreground">Grade de tamanhos</p>
                <p className="text-xs text-muted-foreground">pares por numeração</p>
              </div>
              <div className="mt-3">
                <GradeTamanhos
                  min={produto.tamanho_min}
                  max={produto.tamanho_max}
                  quantidades={quantidades}
                  onAlterar={(tamanho, quantidade) =>
                    setQuantidades((atual) => {
                      const novo = { ...atual };
                      if (quantidade > 0) novo[String(tamanho)] = quantidade;
                      else delete novo[String(tamanho)];
                      return novo;
                    })
                  }
                />
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-border bg-secondary/50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total de pares</span>
                <span className="tabular font-semibold text-foreground">{totalPares}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular font-semibold text-primary">{moeda(totalValor)}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-2">
              <Button
                size="lg"
                className="h-14 w-full flex-1 text-base sm:h-11 sm:w-auto sm:text-sm"
                onClick={() => adicionar(false)}
              >
                Adicionar ao pedido
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-14 w-full flex-1 text-base sm:h-11 sm:w-auto sm:text-sm"
                onClick={() => adicionar(true)}
              >
                Adicionar e ver pedido
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Pagina>
  );
}
