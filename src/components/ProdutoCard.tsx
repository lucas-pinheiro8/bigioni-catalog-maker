import { Link } from "@tanstack/react-router";
import { moeda } from "@/lib/formato";
import type { Produto } from "@/lib/tipos";

export function ProdutoCard({ produto, pares }: { produto: Produto; pares: number }) {
  const foto = produto.cores[0]?.fotos[0]?.url;

  return (
    <Link
      to="/produto/$referencia"
      params={{ referencia: produto.referencia }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-secondary">
        {foto ? (
          <img
            src={foto}
            alt={`Referência ${produto.referencia} — ${produto.couro} ${produto.cores[0]?.nome ?? ""}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Sem foto
          </div>
        )}
        {pares > 0 && (
          <span className="tabular absolute left-2 top-2 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
            {pares} {pares === 1 ? "par" : "pares"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
          <span className="tabular">Ref. {produto.referencia}</span>
          {produto.linha ? <span>{produto.linha}</span> : null}
        </div>
        <h3 className="font-serif text-lg leading-tight text-foreground">
          Ref. {produto.referencia}
        </h3>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {[produto.couro, produto.solado].filter(Boolean).join(" · ")}
        </p>
        <p className="text-xs text-muted-foreground">
          {produto.cores.map((c) => c.nome).join(" · ")}
        </p>
        <p className="tabular mt-auto pt-3 text-base font-semibold text-primary">
          {moeda(produto.preco)}
          <span className="ml-1 text-xs font-normal text-muted-foreground">/ par</span>
        </p>
      </div>
    </Link>
  );
}
