import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const esquemaFoto = z.object({
  url: z.string().optional(),
  dataUrl: z.string().optional(),
});

const esquemaCor = z.object({
  nome: z.string().trim().min(1).max(40),
  fotos: z.array(esquemaFoto).max(6),
});

const esquemaProduto = z.object({
  token: z.string(),
  id: z.string().uuid().optional(),
  referencia: z.string().trim().min(1).max(20),
  nome: z.string().trim().min(1).max(120),
  categoria: z.enum(["masculino", "feminino", "infantil"]),
  couro: z.string().trim().max(60),
  solado: z.string().trim().max(60),
  tamanho_min: z.number().int().min(15).max(50),
  tamanho_max: z.number().int().min(15).max(50),
  preco: z.number().min(0).max(100000),
  ativo: z.boolean(),
  cores: z.array(esquemaCor).min(1).max(12),
});

export const entrarAdmin = createServerFn({ method: "POST" })
  .inputValidator((entrada: { senha: string }) => z.object({ senha: z.string().min(1).max(200) }).parse(entrada))
  .handler(async ({ data }) => {
    const { senhaCorreta, gerarToken } = await import("./admin.server");
    if (!senhaCorreta(data.senha)) throw new Error("Senha incorreta.");
    return { token: await gerarToken() };
  });

export const validarSessaoAdmin = createServerFn({ method: "POST" })
  .inputValidator((entrada: { token: string }) => z.object({ token: z.string() }).parse(entrada))
  .handler(async ({ data }) => {
    const { tokenValido } = await import("./admin.server");
    return { valido: await tokenValido(data.token) };
  });

export const salvarProduto = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) => esquemaProduto.parse(entrada))
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.tamanho_max < data.tamanho_min) throw new Error("Tamanho final menor que o inicial.");

    const campos = {
      referencia: data.referencia,
      nome: data.nome,
      categoria: data.categoria,
      couro: data.couro,
      solado: data.solado,
      tamanho_min: data.tamanho_min,
      tamanho_max: data.tamanho_max,
      preco: data.preco,
      ativo: data.ativo,
    };

    let produtoId = data.id;
    if (produtoId) {
      const { error } = await supabaseAdmin.from("produtos").update(campos).eq("id", produtoId);
      if (error) throw new Error(error.message);
      await supabaseAdmin.from("produto_cores").delete().eq("produto_id", produtoId);
    } else {
      const { data: criado, error } = await supabaseAdmin.from("produtos").insert(campos).select("id").single();
      if (error) throw new Error(error.message);
      produtoId = criado.id;
    }

    for (const [indice, cor] of data.cores.entries()) {
      const { data: corCriada, error: erroCor } = await supabaseAdmin
        .from("produto_cores")
        .insert({ produto_id: produtoId, nome: cor.nome.toUpperCase(), ordem: indice })
        .select("id")
        .single();
      if (erroCor) throw new Error(erroCor.message);

      for (const [ordem, foto] of cor.fotos.entries()) {
        let url = foto.url ?? "";
        if (foto.dataUrl) {
          const casamento = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(foto.dataUrl);
          if (!casamento) throw new Error("Formato de imagem inválido.");
          const tipo = casamento[1] ?? "image/jpeg";
          const bytes = Uint8Array.from(atob(casamento[2] ?? ""), (c) => c.charCodeAt(0));
          if (bytes.byteLength > 5 * 1024 * 1024) throw new Error("Imagem maior que 5 MB.");
          const extensao = (tipo.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
          const caminho = `${produtoId}/${crypto.randomUUID()}.${extensao}`;
          const { error: erroUpload } = await supabaseAdmin.storage
            .from("produtos")
            .upload(caminho, bytes, { contentType: tipo, upsert: false });
          if (erroUpload) throw new Error(erroUpload.message);
          url = `/api/public/foto/${caminho}`;
        }
        if (!url) continue;
        const { error: erroFoto } = await supabaseAdmin
          .from("produto_fotos")
          .insert({ cor_id: corCriada.id, url, ordem });
        if (erroFoto) throw new Error(erroFoto.message);
      }
    }

    return { id: produtoId };
  });

export const excluirProduto = createServerFn({ method: "POST" })
  .inputValidator((entrada: { token: string; id: string }) =>
    z.object({ token: z.string(), id: z.string().uuid() }).parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("produtos").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
