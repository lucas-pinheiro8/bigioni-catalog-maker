import { Minus, Plus } from "lucide-react";
import { faixaTamanhos } from "@/lib/tipos";

interface Props {
  min: number;
  max: number;
  quantidades: Record<string, number>;
  onAlterar: (tamanho: number, quantidade: number) => void;
  compacto?: boolean;
}

export function GradeTamanhos({ min, max, quantidades, onAlterar, compacto }: Props) {
  const tamanhos = faixaTamanhos(min, max);

  return (
    <div className="flex flex-wrap gap-2">
      {tamanhos.map((tamanho) => {
        const quantidade = quantidades[String(tamanho)] ?? 0;
        const ativo = quantidade > 0;

        if (!ativo) {
          return (
            <button
              key={tamanho}
              type="button"
              onClick={() => onAlterar(tamanho, 1)}
              className={`tabular rounded-full border border-border bg-card font-medium text-muted-foreground transition-colors hover:border-caramelo hover:bg-secondary ${
                compacto ? "h-9 w-11 text-xs" : "h-11 w-13 px-3 text-sm"
              }`}
            >
              {tamanho}
            </button>
          );
        }

        return (
          <div
            key={tamanho}
            className={`flex items-center gap-1 rounded-full border border-caramelo bg-caramelo/15 px-2 ${
              compacto ? "h-9" : "h-11"
            }`}
          >
            <span className="tabular pl-1 text-xs font-semibold text-foreground">{tamanho}</span>
            <button
              type="button"
              aria-label={`Diminuir tamanho ${tamanho}`}
              onClick={() => onAlterar(tamanho, quantidade - 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary"
            >
              <Minus className="h-3 w-3" />
            </button>
            <input
              inputMode="numeric"
              aria-label={`Pares do tamanho ${tamanho}`}
              value={quantidade}
              onChange={(e) => {
                const valor = Number(e.target.value.replace(/\D/g, ""));
                onAlterar(tamanho, Number.isFinite(valor) ? Math.min(valor, 999) : 0);
              }}
              className="tabular w-8 bg-transparent text-center text-sm font-semibold text-foreground outline-none"
            />
            <button
              type="button"
              aria-label={`Aumentar tamanho ${tamanho}`}
              onClick={() => onAlterar(tamanho, quantidade + 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
