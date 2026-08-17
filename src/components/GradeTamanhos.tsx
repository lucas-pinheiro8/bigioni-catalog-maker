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
    <div
      className={
        compacto
          ? "grid grid-cols-5 gap-1.5 sm:grid-cols-8"
          : "grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8"
      }
    >
      {tamanhos.map((tamanho) => {
        const quantidade = quantidades[String(tamanho)] ?? 0;
        const ativo = quantidade > 0;
        return (
          <div
            key={tamanho}
            className={`rounded-lg border p-1.5 text-center transition-colors ${
              ativo ? "border-caramelo bg-caramelo/10" : "border-border bg-card"
            }`}
          >
            <div className="tabular text-xs font-semibold text-foreground">{tamanho}</div>
            <div className="mt-1 flex items-center justify-between gap-1">
              <button
                type="button"
                aria-label={`Diminuir tamanho ${tamanho}`}
                onClick={() => onAlterar(tamanho, Math.max(0, quantidade - 1))}
                className="flex h-6 w-6 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:bg-secondary disabled:opacity-40"
                disabled={quantidade === 0}
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                inputMode="numeric"
                aria-label={`Pares do tamanho ${tamanho}`}
                value={quantidade === 0 ? "" : quantidade}
                placeholder="0"
                onChange={(e) => {
                  const valor = Number(e.target.value.replace(/\D/g, ""));
                  onAlterar(tamanho, Number.isFinite(valor) ? Math.min(valor, 999) : 0);
                }}
                className="tabular w-full min-w-0 bg-transparent text-center text-sm font-medium text-foreground outline-none"
              />
              <button
                type="button"
                aria-label={`Aumentar tamanho ${tamanho}`}
                onClick={() => onAlterar(tamanho, quantidade + 1)}
                className="flex h-6 w-6 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:bg-secondary"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
