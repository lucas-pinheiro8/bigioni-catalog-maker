import { supabase } from "@/integrations/supabase/client";
import type { Categoria, Produto } from "./tipos";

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

interface LinhaProduto {
  id: string;
  referencia: string;
  nome: string;
  categoria: string;
  couro: string;
  solado: string;
  tamanho_min: number;
  tamanho_max: number;
  preco: number | string;
  ativo: boolean;
  produto_cores: LinhaCor[];
}

const SELECAO =
  "id, referencia, nome, categoria, couro, solado, tamanho_min, tamanho_max, preco, ativo, produto_cores(id, nome, ordem, produto_fotos(id, url, ordem))";

function mapear(linha: LinhaProduto): Produto {
  return {
    id: linha.id,
    referencia: linha.referencia,
    nome: linha.nome,
    categoria: linha.categoria as Categoria,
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

export async function listarProdutos(incluirInativos = false): Promise<Produto[]> {
  let consulta = supabase.from("produtos").select(SELECAO).order("referencia");
  if (!incluirInativos) consulta = consulta.eq("ativo", true);
  const { data, error } = await consulta;
  if (error) throw error;
  return ((data ?? []) as unknown as LinhaProduto[]).map(mapear);
}

export async function buscarProduto(referencia: string): Promise<Produto | null> {
  const { data, error } = await supabase
    .from("produtos")
    .select(SELECAO)
    .eq("referencia", referencia)
    .maybeSingle();
  if (error) throw error;
  return data ? mapear(data as unknown as LinhaProduto) : null;
}

export const produtosQueryKey = (incluirInativos = false) => ["produtos", incluirInativos] as const;
