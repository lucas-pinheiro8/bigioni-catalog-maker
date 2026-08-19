import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import type { ReactNode } from "react";
import logoClaro from "@/assets/logo-bigioni-claro.png.asset.json";
import logoEscuro from "@/assets/logo-bigioni-escuro.png.asset.json";

import { EMPRESA } from "@/lib/empresa";
import { usePedido } from "@/lib/pedido-store";


export function Cabecalho() {
  const { totalPares } = usePedido();

  return (
    <header className="sticky top-0 z-40 bg-[#0b0b0b] text-[#f3ece2] shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-3">
          <img
            src={logoClaro.url}
            alt="Bigioni — calçados de couro"
            className="h-10 w-auto sm:h-12"
          />

          <span className="sr-only">Bigioni</span>
        </Link>


        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            to="/"
            className="hidden rounded-md px-3 py-2 text-sm tracking-wide text-[#e8dcca] transition-colors hover:text-white sm:block"
            activeProps={{ className: "text-white" }}
          >
            Catálogo
          </Link>
          <Link
            to="/pedido"
            className="relative inline-flex min-h-12 items-center gap-2 rounded-md border border-[#4a3b2c] bg-[#1a1512] px-4 py-3 text-base font-medium sm:min-h-10 sm:px-3 sm:py-2 sm:text-sm text-[#f3ece2] transition-colors hover:bg-[#251d17]"
          >
            <ShoppingBag className="h-5 w-5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Meu pedido</span>
            <span className="tabular rounded bg-caramelo px-1.5 py-0.5 text-xs font-semibold text-[#1a1512]">
              {totalPares}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="mt-16 border-t border-border bg-secondary/60">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">
        <img src={logoEscuro.url} alt="Bigioni" className="h-8 w-auto" />

        <p className="mt-4 font-medium text-foreground">{EMPRESA.razaoSocial}</p>
        <p className="tabular mt-1">CNPJ {EMPRESA.cnpj}</p>
        <p className="mt-1">
          {EMPRESA.endereco} — {EMPRESA.bairro}
        </p>
        <p>
          {EMPRESA.cidade} · CEP {EMPRESA.cep}
        </p>
        <p className="mt-1">{EMPRESA.telefone} · {EMPRESA.email}</p>
        <Link to="/admin" className="mt-4 inline-block text-xs underline-offset-4 hover:underline">
          Área administrativa
        </Link>
      </div>
    </footer>
  );
}


export function Pagina({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Cabecalho />
      <main className="flex-1">{children}</main>
      <Rodape />
    </div>
  );
}
