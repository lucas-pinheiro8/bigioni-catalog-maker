import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DADOS_CLIENTE_VAZIO,
  PRECO_CAIXA_MARCA,
  totalParesItem,
  totalValorItem,
  type DadosCliente,
  type ItemPedido,
} from "./tipos";

const CHAVE_ITENS = "bigioni:pedido:itens";
const CHAVE_CLIENTE = "bigioni:pedido:cliente";
const CHAVE_MARCA = "bigioni:pedido:marca";

export interface MarcaPropria {
  ativa: boolean;
  instrucoes: string;
  logoUrl: string;
  logoNome: string;
}

export const MARCA_VAZIA: MarcaPropria = {
  ativa: false,
  instrucoes: "",
  logoUrl: "",
  logoNome: "",
};

interface PedidoContexto {
  itens: ItemPedido[];
  cliente: DadosCliente;
  marca: MarcaPropria;
  pronto: boolean;
  totalPares: number;
  totalValor: number;
  totalCaixas: number;
  totalGeral: number;
  paresDoProduto: (produtoId: string) => number;
  adicionarItem: (item: ItemPedido) => void;
  atualizarQuantidade: (chave: string, tamanho: number, quantidade: number) => void;
  removerItem: (chave: string) => void;
  limparPedido: () => void;
  setCliente: (dados: DadosCliente) => void;
  setMarca: (marca: MarcaPropria) => void;
}

const Contexto = createContext<PedidoContexto | null>(null);

/** sessionStorage: o pedido some quando a aba/navegador é fechado. */
function ler<T>(chave: string, padrao: T): T {
  try {
    const bruto = window.sessionStorage.getItem(chave);
    return bruto ? (JSON.parse(bruto) as T) : padrao;
  } catch {
    return padrao;
  }
}

function gravar(chave: string, valor: unknown) {
  try {
    window.sessionStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* ignora */
  }
}

export function PedidoProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemPedido[]>([]);
  const [cliente, setCliente] = useState<DadosCliente>(DADOS_CLIENTE_VAZIO);
  const [marca, setMarca] = useState<MarcaPropria>(MARCA_VAZIA);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    // Limpa resíduos de versões anteriores que usavam localStorage.
    try {
      [CHAVE_ITENS, CHAVE_CLIENTE, CHAVE_MARCA].forEach((c) => window.localStorage.removeItem(c));
    } catch {
      /* ignora */
    }
    setItens(ler<ItemPedido[]>(CHAVE_ITENS, []));
    setCliente({ ...DADOS_CLIENTE_VAZIO, ...ler<Partial<DadosCliente>>(CHAVE_CLIENTE, {}) });
    setMarca({ ...MARCA_VAZIA, ...ler<Partial<MarcaPropria>>(CHAVE_MARCA, {}) });
    setPronto(true);
  }, []);

  useEffect(() => {
    if (!pronto) return;
    gravar(CHAVE_ITENS, itens);
  }, [itens, pronto]);

  useEffect(() => {
    if (!pronto) return;
    gravar(CHAVE_CLIENTE, cliente);
  }, [cliente, pronto]);

  useEffect(() => {
    if (!pronto) return;
    gravar(CHAVE_MARCA, marca);
  }, [marca, pronto]);

  const valor = useMemo<PedidoContexto>(() => {
    const totalPares = itens.reduce((s, i) => s + totalParesItem(i), 0);
    const totalValor = itens.reduce((s, i) => s + totalValorItem(i), 0);
    const totalCaixas = marca.ativa ? totalPares * PRECO_CAIXA_MARCA : 0;

    return {
      itens,
      cliente,
      marca,
      pronto,
      totalPares,
      totalValor,
      totalCaixas,
      totalGeral: totalValor + totalCaixas,
      paresDoProduto: (produtoId) =>
        itens.filter((i) => i.produtoId === produtoId).reduce((s, i) => s + totalParesItem(i), 0),
      adicionarItem: (novo) =>
        setItens((atuais) => {
          const existente = atuais.find((i) => i.chave === novo.chave);
          if (!existente) return [...atuais, novo];
          return atuais.map((i) =>
            i.chave === novo.chave
              ? {
                  ...i,
                  quantidades: Object.entries(novo.quantidades).reduce<Record<string, number>>(
                    (acc, [tam, qtd]) => ({ ...acc, [tam]: (acc[tam] ?? 0) + qtd }),
                    { ...i.quantidades },
                  ),
                }
              : i,
          );
        }),
      atualizarQuantidade: (chave, tamanho, quantidade) =>
        setItens((atuais) =>
          atuais.map((i) => {
            if (i.chave !== chave) return i;
            const quantidades = { ...i.quantidades };
            if (quantidade > 0) quantidades[String(tamanho)] = quantidade;
            else delete quantidades[String(tamanho)];
            return { ...i, quantidades };
          }),
        ),
      removerItem: (chave) => setItens((atuais) => atuais.filter((i) => i.chave !== chave)),
      limparPedido: () => {
        setItens([]);
        setMarca(MARCA_VAZIA);
      },
      setCliente,
      setMarca,
    };
  }, [itens, cliente, marca, pronto]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function usePedido(): PedidoContexto {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("usePedido precisa estar dentro de PedidoProvider");
  return ctx;
}
