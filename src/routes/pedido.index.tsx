import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { Pagina } from "@/components/Layout";
import { GradeTamanhos } from "@/components/GradeTamanhos";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { moeda, pares } from "@/lib/formato";
import { usePedido } from "@/lib/pedido-store";
import { PRECO_CAIXA_MARCA, totalParesItem, totalValorItem } from "@/lib/tipos";

export const Route = createFileRoute("/pedido/")({
  head: () => ({
    meta: [
      { title: "Meu pedido — Bigioni Atacado" },
      {
        name: "description",
        content: "Revise as grades de tamanhos e as quantidades do seu pedido de atacado Bigioni.",
      },
      { property: "og:title", content: "Meu pedido — Bigioni Atacado" },
      {
        property: "og:description",
        content: "Revise grades, quantidades e valores antes de gerar o pedido em PDF.",
      },
    ],
  }),
  component: PedidoPage,
});

function PedidoPage() {
  const { itens, totalPares, totalValor, totalCaixas, totalGeral, atualizarQuantidade, removerItem, marca, setMarca, limparPedido } =
    usePedido();

  return (
    <Pagina>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-serif text-3xl text-foreground sm:text-4xl">Meu pedido</h1>

        {itens.length === 0 ? (
          <div className="mt-8 rounded-xl border border-border bg-card p-10 text-center">
            <p className="text-muted-foreground">Seu pedido ainda está vazio.</p>
            <Button asChild className="mt-6">
              <Link to="/">Ver catálogo</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-8 space-y-5">
              {itens.map((item) => (
                <article key={item.chave} className="rounded-xl border border-border bg-card p-4 sm:p-5">
                  <div className="flex items-start gap-4">
                    {item.foto ? (
                      <img
                        src={item.foto}
                        alt={`${item.nome} ${item.cor}`}
                        className="h-20 w-20 rounded-lg object-cover"
                        loading="lazy"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="tabular text-xs uppercase tracking-widest text-muted-foreground">
                        Ref. {item.referencia}
                      </p>
                      <h2 className="font-serif text-xl text-foreground">{item.nome}</h2>
                      <p className="text-sm text-muted-foreground">
                        {item.cor} · {item.couro} · Solado {item.solado}
                      </p>
                      <p className="tabular mt-1 text-sm text-foreground">{moeda(item.preco)} / par</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removerItem(item.chave)}
                      aria-label={`Remover ${item.nome} ${item.cor}`}
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4">
                    <GradeTamanhos
                      min={item.tamanhoMin}
                      max={item.tamanhoMax}
                      quantidades={item.quantidades}
                      onAlterar={(tamanho, qtd) => atualizarQuantidade(item.chave, tamanho, qtd)}
                      compacto
                    />
                  </div>

                  <div className="tabular mt-4 flex justify-between border-t border-border pt-3 text-sm">
                    <span className="text-muted-foreground">{pares(totalParesItem(item))}</span>
                    <span className="font-semibold text-foreground">{moeda(totalValorItem(item))}</span>
                  </div>
                </article>
              ))}
            </div>

            <section className="mt-8 rounded-xl border border-border bg-secondary/50 p-5">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="marca"
                  checked={marca.ativa}
                  onCheckedChange={(v) => setMarca({ ...marca, ativa: v === true })}
                />
                <div className="flex-1">
                  <label htmlFor="marca" className="font-medium text-foreground">
                    Usar marca / caixa própria do cliente
                  </label>
                  <p className="text-sm text-muted-foreground">
                    O material de marca deve ser enviado à fábrica antes da produção. Acréscimo de {moeda(PRECO_CAIXA_MARCA)} por par.
                  </p>
                  {marca.ativa ? (
                    <Textarea
                      className="mt-3 bg-card"
                      rows={3}
                      placeholder="Instruções sobre a marca, caixas, etiquetas e palmilhas."
                      value={marca.instrucoes}
                      onChange={(e) => setMarca({ ...marca, instrucoes: e.target.value })}
                    />
                  ) : null}
                </div>
              </div>
            </section>

            <section className="tabular mt-8 rounded-xl border border-border bg-card p-5">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Total de pares</span>
                <span>{totalPares}</span>
              </div>
              <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                <span>Subtotal dos produtos</span>
                <span>{moeda(totalValor)}</span>
              </div>
              {totalCaixas > 0 ? (
                <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                  <span>Caixa com marca do cliente ({moeda(PRECO_CAIXA_MARCA)} por par)</span>
                  <span>{moeda(totalCaixas)}</span>
                </div>
              ) : null}
              <div className="mt-3 flex justify-between border-t border-border pt-3 text-lg font-semibold text-foreground">
                <span>Total do pedido</span>
                <span>{moeda(totalGeral)}</span>
              </div>
            </section>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button variant="ghost" onClick={limparPedido} className="h-12 text-base sm:order-1 sm:h-10 sm:text-sm">
                Limpar pedido
              </Button>
              <div className="flex flex-col gap-3 sm:flex-row sm:order-2">
                <Button asChild variant="outline" className="h-12 text-base sm:h-10 sm:text-sm">
                  <Link to="/">Continuar comprando</Link>
                </Button>
                <Button asChild disabled={totalPares === 0} className="h-12 text-base sm:h-10 sm:text-sm">
                  <Link to="/pedido/dados">Continuar para dados</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </Pagina>
  );
}
