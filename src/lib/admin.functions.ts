import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Fotos e banners ficam em buckets públicos; estas URLs vêm do próprio Supabase do projeto. */
const esquemaUrlImagem = z.string().trim().url().max(500);

const esquemaCor = z.object({
  nome: z.string().trim().min(1).max(40),
  fotos: z.array(esquemaUrlImagem).max(6),
});

const esquemaProduto = z.object({
  token: z.string().max(200),
  id: z.string().uuid().optional(),
  referencia: z.string().trim().min(1).max(20),
  linha: z.string().trim().max(60),
  couro: z.string().trim().max(60),
  solado: z.string().trim().max(60),
  tamanho_min: z.number().int().min(15).max(50),
  tamanho_max: z.number().int().min(15).max(50),
  preco: z.number().min(0).max(100000),
  ativo: z.boolean(),
  cores: z.array(esquemaCor).min(1).max(12),
});

const esquemaToken = z.object({ token: z.string().max(200) });

/** Extrai o caminho do arquivo a partir da URL pública do bucket (ou null se não for nosso). */
export function caminhoNoBucket(url: string, bucket: string): string | null {
  const marcador = `/storage/v1/object/public/${bucket}/`;
  const posicao = url.indexOf(marcador);
  if (posicao < 0) return null;
  const caminho = decodeURIComponent(url.slice(posicao + marcador.length));
  return caminho && !caminho.includes("..") ? caminho : null;
}

function urlDoNossoSupabase(url: string): boolean {
  const base = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "";
  return !!base && url.startsWith(`${base.replace(/\/$/, "")}/storage/v1/object/public/`);
}

export const entrarAdmin = createServerFn({ method: "POST" })
  .inputValidator((entrada: { senha: string }) =>
    z.object({ senha: z.string().min(1).max(200) }).parse(entrada),
  )
  .handler(async ({ data }) => {
    const { entrar } = await import("./admin.server");
    return { token: await entrar(data.senha) };
  });

export const validarSessaoAdmin = createServerFn({ method: "POST" })
  .inputValidator((entrada: { token: string }) => esquemaToken.parse(entrada))
  .handler(async ({ data }) => {
    const { tokenValido } = await import("./admin.server");
    return { valido: await tokenValido(data.token) };
  });

/** Lista completa (inclusive inativos) — só para o painel. */
export const listarProdutosAdmin = createServerFn({ method: "POST" })
  .inputValidator((entrada: { token: string }) => esquemaToken.parse(entrada))
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { SELECAO_PRODUTO, mapearProduto } = await import("./catalogo");
    const { data: linhas, error } = await supabaseAdmin
      .from("produtos")
      .select(SELECAO_PRODUTO)
      .order("referencia");
    if (error) throw new Error(error.message);
    return (linhas ?? []).map((l) => mapearProduto(l as never));
  });

/**
 * Gera uma URL assinada para o navegador enviar a imagem DIRETO ao Supabase.
 * Assim a foto não passa pelo servidor (que tem limite de ~4,5 MB por requisição na Vercel).
 */
export const criarUploadAssinado = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) =>
    z
      .object({
        token: z.string().max(200),
        bucket: z.enum(["produtos", "banners"]),
        tipo: z.enum(["image/jpeg", "image/webp", "image/png"]),
      })
      .parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const extensao = data.tipo.split("/")[1]!.replace("jpeg", "jpg");
    const caminho = `${new Date().getFullYear()}/${crypto.randomUUID()}.${extensao}`;
    const { data: assinado, error } = await supabaseAdmin.storage
      .from(data.bucket)
      .createSignedUploadUrl(caminho);
    if (error || !assinado) throw new Error(error?.message ?? "Não foi possível preparar o envio.");
    const { data: publico } = supabaseAdmin.storage.from(data.bucket).getPublicUrl(caminho);
    return { caminho, tokenUpload: assinado.token, urlPublica: publico.publicUrl };
  });

export const salvarProduto = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) => esquemaProduto.parse(entrada))
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.tamanho_max < data.tamanho_min) throw new Error("Tamanho final menor que o inicial.");
    for (const cor of data.cores) {
      for (const url of cor.fotos) {
        if (!urlDoNossoSupabase(url))
          throw new Error("Foto com endereço inválido. Envie a imagem novamente.");
      }
    }

    const campos = {
      referencia: data.referencia,
      linha: data.linha,
      couro: data.couro,
      solado: data.solado,
      tamanho_min: data.tamanho_min,
      tamanho_max: data.tamanho_max,
      preco: Math.round(data.preco * 100) / 100,
      ativo: data.ativo,
    };

    let produtoId = data.id;
    let fotosAntigas: string[] = [];

    if (produtoId) {
      const { data: cores } = await supabaseAdmin
        .from("produto_cores")
        .select("produto_fotos(url)")
        .eq("produto_id", produtoId);
      fotosAntigas = (cores ?? []).flatMap((c) =>
        ((c as { produto_fotos: { url: string }[] }).produto_fotos ?? []).map((f) => f.url),
      );
      const { error } = await supabaseAdmin.from("produtos").update(campos).eq("id", produtoId);
      if (error) throw new Error(traduzirErro(error.message));
      await supabaseAdmin.from("produto_cores").delete().eq("produto_id", produtoId);
    } else {
      const { data: criado, error } = await supabaseAdmin
        .from("produtos")
        .insert(campos)
        .select("id")
        .single();
      if (error) throw new Error(traduzirErro(error.message));
      produtoId = criado.id;
    }

    for (const [indice, cor] of data.cores.entries()) {
      const { data: corCriada, error: erroCor } = await supabaseAdmin
        .from("produto_cores")
        .insert({ produto_id: produtoId, nome: cor.nome.toUpperCase(), ordem: indice })
        .select("id")
        .single();
      if (erroCor) throw new Error(erroCor.message);
      if (cor.fotos.length) {
        const { error: erroFoto } = await supabaseAdmin
          .from("produto_fotos")
          .insert(cor.fotos.map((url, ordem) => ({ cor_id: corCriada.id, url, ordem })));
        if (erroFoto) throw new Error(erroFoto.message);
      }
    }

    // Apaga do storage as fotos que saíram do produto.
    const usadas = new Set(data.cores.flatMap((c) => c.fotos));
    const remover = fotosAntigas
      .filter((url) => !usadas.has(url))
      .map((url) => caminhoNoBucket(url, "produtos"))
      .filter((c): c is string => !!c);
    if (remover.length) await supabaseAdmin.storage.from("produtos").remove(remover);

    return { id: produtoId };
  });

export const excluirProduto = createServerFn({ method: "POST" })
  .inputValidator((entrada: { token: string; id: string }) =>
    z.object({ token: z.string().max(200), id: z.string().uuid() }).parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cores } = await supabaseAdmin
      .from("produto_cores")
      .select("produto_fotos(url)")
      .eq("produto_id", data.id);
    const { error } = await supabaseAdmin.from("produtos").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    const caminhos = (cores ?? [])
      .flatMap((c) =>
        ((c as { produto_fotos: { url: string }[] }).produto_fotos ?? []).map((f) => f.url),
      )
      .map((url) => caminhoNoBucket(url, "produtos"))
      .filter((c): c is string => !!c);
    if (caminhos.length) await supabaseAdmin.storage.from("produtos").remove(caminhos);
    return { ok: true };
  });

/** Últimos pedidos recebidos pelo site. */
export const listarPedidosAdmin = createServerFn({ method: "POST" })
  .inputValidator((entrada: { token: string }) => esquemaToken.parse(entrada))
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pedidos, error } = await supabaseAdmin
      .from("pedidos")
      .select("id, numero, cliente, total_pares, total_valor, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (pedidos ?? []).map((p) => ({
      id: p.id,
      numero: p.numero,
      razaoSocial: String((p.cliente as Record<string, unknown>)?.["razaoSocial"] ?? ""),
      cidade: String((p.cliente as Record<string, unknown>)?.["cidade"] ?? ""),
      totalPares: p.total_pares,
      totalValor: Number(p.total_valor),
      criadoEm: p.created_at,
    }));
  });

function traduzirErro(mensagem: string): string {
  if (mensagem.includes("duplicate key") && mensagem.includes("referencia")) {
    return "Já existe um produto com essa referência.";
  }
  return mensagem;
}
