import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { moeda } from "@/lib/formato";
import { LOGO_ESCURO } from "@/lib/logos";
import { gerarPdfPedido, nomeArquivoPedido } from "@/lib/pdf-pedido";
import { buscarPedido } from "@/lib/pedidos.functions";
import { PRECO_CAIXA_MARCA, totalParesItem, totalValorItem } from "@/lib/tipos";

/**
 * Página do pedido aberta pelo link que chega no WhatsApp do comercial.
 * O endereço tem um código aleatório (UUID), então só quem recebeu o link consegue abrir.
 */
export const Route = createFileRoute("/p/$id")({
  loader: async ({ params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) return { pedido: null };
    return { pedido: await buscarPedido({ data: { id: params.id } }) };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.pedido
          ? `Pedido #${loaderData.pedido.numero} — Bigioni`
          : "Pedido — Bigioni",
      },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: PaginaPedido,
});

function PaginaPedido() {
  const { pedido } = Route.useLoaderData();
  const [gerando, setGerando] = useState(false);

  if (!pedido) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-2xl text-foreground">Pedido não encontrado</h1>
        <p className="mt-2 text-sm text-muted-foreground">Confira se o link foi copiado inteiro.</p>
        <Button asChild className="mt-6">
          <Link to="/">Ir para o catálogo</Link>
        </Button>
      </div>
    );
  }

  const c = pedido.cliente;
  const tamanhos = [
    ...new Set(pedido.itens.flatMap((i) => Object.keys(i.quantidades).map(Number))),
  ].sort((a, b) => a - b);

  async function baixar() {
    if (!pedido) return;
    setGerando(true);
    try {
      const blob = await gerarPdfPedido({
        itens: pedido.itens,
        cliente: pedido.cliente,
        marca: pedido.marca,
        numero: pedido.numero,
        data: new Date(pedido.criadoEm),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeArquivoPedido(pedido.cliente, pedido.numero);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-8 print:max-w-none print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <img src={LOGO_ESCURO} alt="Bigioni" className="h-12 w-auto" />
          <div className="text-right">
            <h1 className="font-serif text-2xl text-foreground">Pedido #{pedido.numero}</h1>
            <p className="tabular text-sm text-muted-foreground">
              {new Date(pedido.criadoEm).toLocaleString("pt-BR", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </p>
          </div>
        </header>

        <div className="mt-5 flex flex-wrap gap-2 print:hidden">
          <Button onClick={() => void baixar()} disabled={gerando}>
            {gerando ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Baixar PDF
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> Imprimir
          </Button>
        </div>

        <section className="mt-6 grid gap-x-6 gap-y-1 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
          <Campo rotulo="Razão social" valor={c.razaoSocial} />
          <Campo rotulo={c.cnpj ? "CNPJ" : "CPF"} valor={c.cnpj || c.cpf} />
          <Campo rotulo="Inscrição estadual" valor={c.inscricaoEstadual} />
          <Campo rotulo="Telefone" valor={c.telefone} />
          <Campo rotulo="E-mail" valor={c.email} />
          <Campo
            rotulo="Endereço"
            valor={`${[c.endereco, c.numero, c.bairro].filter(Boolean).join(", ")} — ${c.cidade}/${c.uf} — CEP ${c.cep}`}
          />
        </section>

        <div className="mt-6 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-secondary text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Ref.</th>
                <th className="px-3 py-2 text-left">Linha / couro</th>
                <th className="px-3 py-2 text-left">Cor</th>
                {tamanhos.map((t) => (
                  <th key={t} className="px-1.5 py-2 text-center tabular">
                    {t}
                  </th>
                ))}
                <th className="px-3 py-2 text-center">Pares</th>
                <th className="px-3 py-2 text-right">Unit.</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pedido.itens.map((item) => (
                <tr key={item.chave}>
                  <td className="px-3 py-2 tabular font-medium">{item.referencia}</td>
                  <td className="px-3 py-2">
                    {[item.linha, item.couro, item.solado].filter(Boolean).join(" · ")}
                  </td>
                  <td className="px-3 py-2">{item.cor}</td>
                  {tamanhos.map((t) => (
                    <td key={t} className="px-1.5 py-2 text-center tabular">
                      {item.quantidades[String(t)] || ""}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-center tabular">{totalParesItem(item)}</td>
                  <td className="px-3 py-2 text-right tabular">{moeda(item.preco)}</td>
                  <td className="px-3 py-2 text-right tabular">{moeda(totalValorItem(item))}</td>
                </tr>
              ))}
              {pedido.marca.ativa ? (
                <tr>
                  <td className="px-3 py-2" colSpan={3 + tamanhos.length}>
                    Caixa com marca do cliente
                  </td>
                  <td className="px-3 py-2 text-center tabular">{pedido.totalPares}</td>
                  <td className="px-3 py-2 text-right tabular">{moeda(PRECO_CAIXA_MARCA)}</td>
                  <td className="px-3 py-2 text-right tabular">
                    {moeda(pedido.totalPares * PRECO_CAIXA_MARCA)}
                  </td>
                </tr>
              ) : null}
            </tbody>
            <tfoot className="bg-secondary font-semibold">
              <tr>
                <td className="px-3 py-2" colSpan={3 + tamanhos.length}>
                  Total do pedido
                </td>
                <td className="px-3 py-2 text-center tabular">{pedido.totalPares}</td>
                <td />
                <td className="px-3 py-2 text-right tabular">{moeda(pedido.totalGeral)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {pedido.marca.ativa ? (
          <section className="mt-6 rounded-xl border border-border bg-card p-4 text-sm">
            <h2 className="font-medium text-foreground">Marca / caixa do cliente</h2>
            <p className="mt-1 text-muted-foreground">
              {pedido.marca.instrucoes || "Utilizar marca e embalagem próprias do cliente."}
            </p>
            {pedido.marca.logoUrl ? (
              <a
                href={pedido.marca.logoUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block"
              >
                <img
                  src={pedido.marca.logoUrl}
                  alt="Logo enviada pelo cliente"
                  className="max-h-32 rounded border border-border bg-white p-2"
                />
              </a>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}

function Campo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <p className="py-1">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{rotulo}: </span>
      <span className="text-foreground">{valor || "—"}</span>
    </p>
  );
}
