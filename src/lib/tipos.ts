export type Categoria = "masculino" | "feminino" | "infantil";

export interface FotoCor {
  id: string;
  url: string;
  ordem: number;
}

export interface CorProduto {
  id: string;
  nome: string;
  ordem: number;
  fotos: FotoCor[];
}

export interface Produto {
  id: string;
  referencia: string;
  nome: string;
  categoria: Categoria;
  couro: string;
  solado: string;
  tamanho_min: number;
  tamanho_max: number;
  preco: number;
  ativo: boolean;
  cores: CorProduto[];
}

/** Uma linha do pedido: produto + cor, com quantidade por tamanho. */
export interface ItemPedido {
  chave: string;
  produtoId: string;
  referencia: string;
  nome: string;
  categoria: Categoria;
  couro: string;
  solado: string;
  preco: number;
  cor: string;
  foto: string | null;
  tamanhoMin: number;
  tamanhoMax: number;
  quantidades: Record<string, number>;
}

export interface DadosCliente {
  razaoSocial: string;
  cnpj: string;
  inscricaoEstadual: string;
  email: string;
  telefone: string;
  cep: string;
  endereco: string;
  numero: string;
  bairro: string;
  cidade: string;
  uf: string;
  observacoes: string;
}

export const DADOS_CLIENTE_VAZIO: DadosCliente = {
  razaoSocial: "",
  cnpj: "",
  inscricaoEstadual: "",
  email: "",
  telefone: "",
  cep: "",
  endereco: "",
  numero: "",
  bairro: "",
  cidade: "",
  uf: "",
  observacoes: "",
};

export function faixaTamanhos(min: number, max: number): number[] {
  const lista: number[] = [];
  for (let t = min; t <= max; t++) lista.push(t);
  return lista;
}

export function totalParesItem(item: ItemPedido): number {
  return Object.values(item.quantidades).reduce((soma, q) => soma + (q || 0), 0);
}

export function totalValorItem(item: ItemPedido): number {
  return totalParesItem(item) * item.preco;
}
