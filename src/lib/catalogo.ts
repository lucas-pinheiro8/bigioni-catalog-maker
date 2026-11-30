import { supabase } from "@/integrations/supabase/client";
import type { Produto } from "./tipos";

interface LinhaFoto {
  id: string;
  url: string;
  ordem: number;
}

interface LinhaCor {
  id: string;
  nome: string;
  ordem: number;
  produto_fotos: LinhaFoto[];
}

export interface LinhaProduto {
  id: string;
  referencia: string;
  linha: string;
  couro: string;
  solado: string;
  tamanho_min: number;
  tamanho_max: number;
  preco: number | string;
  ativo: boolean;
  produto_cores: LinhaCor[];
}

export const SELECAO_PRODUTO =
  "id, referencia, linha, couro, solado, tamanho_min, tamanho_max, preco, ativo, produto_cores(id, nome, ordem, produto_fotos(id, url, ordem))";

export function mapearProduto(linha: LinhaProduto): Produto {
  return {
    id: linha.id,
    referencia: linha.referencia,
    linha: linha.linha ?? "",
    couro: linha.couro,
    solado: linha.solado,
    tamanho_min: linha.tamanho_min,
    tamanho_max: linha.tamanho_max,
    preco: Number(linha.preco),
    ativo: linha.ativo,
    cores: [...(linha.produto_cores ?? [])]
      .sort((a, b) => a.ordem - b.ordem)
      .map((cor) => ({
        id: cor.id,
        nome: cor.nome,
        ordem: cor.ordem,
        fotos: [...(cor.produto_fotos ?? [])].sort((a, b) => a.ordem - b.ordem),
      })),
  };
}

export async function listarProdutos(): Promise<Produto[]> {
  const { data, error } = await supabase
    .from("produtos")
    .select(SELECAO_PRODUTO)
    .eq("ativo", true)
    .order("referencia");
  if (error) throw error;
  return ((data ?? []) as unknown as LinhaProduto[]).map(mapearProduto);
}

export async function buscarProduto(referencia: string): Promise<Produto | null> {
  const { data, error } = await supabase
    .from("produtos")
    .select(SELECAO_PRODUTO)
    .eq("referencia", referencia)
    .maybeSingle();
  if (error) throw error;
  return data ? mapearProduto(data as unknown as LinhaProduto) : null;
}

export const produtosQueryKey = (admin = false) => ["produtos", admin] as const;
