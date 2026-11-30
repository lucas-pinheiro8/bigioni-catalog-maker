import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PRECO_CAIXA_MARCA, type DadosCliente, type ItemPedido } from "./tipos";
import type { MarcaPropria } from "./pedido-store";

const texto = (max: number) => z.string().trim().max(max);

const esquemaCliente = z.object({
  razaoSocial: texto(120).min(2),
  cpf: texto(20),
  cnpj: texto(20),
  inscricaoEstadual: texto(30),
  email: texto(120),
  telefone: texto(30).min(8),
  cep: texto(10),
  endereco: texto(150),
  numero: texto(10),
  bairro: texto(80),
  cidade: texto(80),
  uf: texto(2),
});

const esquemaMarca = z.object({
  ativa: z.boolean(),
  instrucoes: texto(500),
  logoUrl: z.union([
    z.literal(""),
    z.string().regex(/^\/api\/public\/marca\/[a-f0-9-]{36}\.(png|jpg|jpeg|webp)$/i),
  ]),
  logoNome: texto(120),
});

const esquemaPedido = z.object({
  cliente: esquemaCliente,
  marca: esquemaMarca,
  itens: z
    .array(
      z.object({
        produtoId: z.string().uuid(),
        cor: texto(40).min(1),
        quantidades: z.record(z.string().regex(/^\d{2}$/), z.number().int().min(0).max(9999)),
      }),
    )
    .min(1)
    .max(300),
});

export type EntradaPedido = z.infer<typeof esquemaPedido>;

export interface PedidoSalvo {
  id: string;
  numero: number;
  criadoEm: string;
  cliente: DadosCliente;
  marca: MarcaPropria;
  itens: ItemPedido[];
  totalPares: number;
  totalGeral: number;
}

const LIMITE_PEDIDOS_POR_IP = 15; // por hora — evita spam
const JANELA_MS = 1000 * 60 * 60;

/**
 * Grava o pedido. Os preços, a referência, o couro etc. vêm SEMPRE do banco,
 * nunca do navegador — assim ninguém consegue mandar um pedido com preço alterado.
 */
export const salvarPedido = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) => esquemaPedido.parse(entrada))
  .handler(async ({ data }): Promise<PedidoSalvo> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { hashOrigem } = await import("./admin.server");
    const origem = await hashOrigem();

    const { count } = await supabaseAdmin
      .from("pedidos")
      .select("id", { count: "exact", head: true })
      .eq("origem_ip_hash", origem)
      .gte("created_at", new Date(Date.now() - JANELA_MS).toISOString());
    if ((count ?? 0) >= LIMITE_PEDIDOS_POR_IP) {
      throw new Error(
        "Muitos pedidos enviados em pouco tempo. Fale direto com o comercial pelo WhatsApp.",
      );
    }

    const ids = [...new Set(data.itens.map((i) => i.produtoId))];
    const { data: produtos, error } = await supabaseAdmin
      .from("produtos")
      .select(
        "id, referencia, linha, couro, solado, tamanho_min, tamanho_max, preco, ativo, produto_cores(nome, produto_fotos(url, ordem))",
      )
      .in("id", ids);
    if (error) throw new Error("Não foi possível conferir os produtos. Tente novamente.");

    const porId = new Map((produtos ?? []).map((p) => [p.id, p]));
    const itens = new Map<string, ItemPedido>();

    for (const entrada of data.itens) {
      const produto = porId.get(entrada.produtoId);
      if (!produto || !produto.ativo) {
        throw new Error("Um dos produtos do pedido não está mais disponível. Revise o pedido.");
      }
      type Cor = { nome: string; produto_fotos: { url: string; ordem: number }[] };
      const cor = ((produto.produto_cores ?? []) as Cor[]).find((c) => c.nome === entrada.cor);
      if (!cor)
        throw new Error(
          `A cor ${entrada.cor} da ref. ${produto.referencia} não está mais disponível.`,
        );

      const quantidades: Record<string, number> = {};
      for (const [tamanho, qtd] of Object.entries(entrada.quantidades)) {
        const t = Number(tamanho);
        if (qtd <= 0) continue;
        if (t < produto.tamanho_min || t > produto.tamanho_max) {
          throw new Error(`Tamanho ${t} fora da grade da ref. ${produto.referencia}.`);
        }
        quantidades[tamanho] = qtd;
      }
      if (Object.keys(quantidades).length === 0) continue;

      const chave = `${produto.id}:${cor.nome}`;
      const existente = itens.get(chave);
      if (existente) {
        for (const [t, q] of Object.entries(quantidades)) {
          existente.quantidades[t] = (existente.quantidades[t] ?? 0) + q;
        }
        continue;
      }
      const foto = [...(cor.produto_fotos ?? [])].sort((a, b) => a.ordem - b.ordem)[0]?.url ?? null;
      itens.set(chave, {
        chave,
        produtoId: produto.id,
        referencia: produto.referencia,
        linha: produto.linha,
        couro: produto.couro,
        solado: produto.solado,
        preco: Number(produto.preco),
        cor: cor.nome,
        foto,
        tamanhoMin: produto.tamanho_min,
        tamanhoMax: produto.tamanho_max,
        quantidades,
      });
    }

    const lista = [...itens.values()];
    const totalPares = lista.reduce(
      (s, i) => s + Object.values(i.quantidades).reduce((a, b) => a + b, 0),
      0,
    );
    if (totalPares === 0) throw new Error("O pedido está sem quantidades.");
    const totalProdutos = lista.reduce(
      (s, i) => s + Object.values(i.quantidades).reduce((a, b) => a + b, 0) * i.preco,
      0,
    );
    const marca: MarcaPropria = data.marca.ativa
      ? data.marca
      : { ativa: false, instrucoes: "", logoUrl: "", logoNome: "" };
    const totalGeral =
      Math.round((totalProdutos + (marca.ativa ? totalPares * PRECO_CAIXA_MARCA : 0)) * 100) / 100;

    const { data: criado, error: erroInsert } = await supabaseAdmin
      .from("pedidos")
      .insert({
        cliente: data.cliente,
        marca: marca as never,
        itens: lista as never,
        total_pares: totalPares,
        total_valor: totalGeral,
        origem_ip_hash: origem,
      })
      .select("id, numero, created_at")
      .single();
    if (erroInsert || !criado)
      throw new Error("Não foi possível registrar o pedido. Tente novamente.");

    return {
      id: criado.id,
      numero: criado.numero,
      criadoEm: criado.created_at,
      cliente: data.cliente,
      marca,
      itens: lista,
      totalPares,
      totalGeral,
    };
  });

/** Página pública do pedido (o id é um UUID aleatório, impossível de adivinhar). */
export const buscarPedido = createServerFn({ method: "GET" })
  .inputValidator((entrada: { id: string }) => z.object({ id: z.string().uuid() }).parse(entrada))
  .handler(async ({ data }): Promise<PedidoSalvo | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: p } = await supabaseAdmin
      .from("pedidos")
      .select("id, numero, created_at, cliente, marca, itens, total_pares, total_valor")
      .eq("id", data.id)
      .maybeSingle();
    if (!p) return null;
    return {
      id: p.id,
      numero: p.numero,
      criadoEm: p.created_at,
      cliente: p.cliente as unknown as DadosCliente,
      marca: p.marca as unknown as MarcaPropria,
      itens: p.itens as unknown as ItemPedido[],
      totalPares: p.total_pares,
      totalGeral: Number(p.total_valor),
    };
  });
