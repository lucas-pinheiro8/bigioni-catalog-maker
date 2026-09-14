import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const adicionarBanner = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) =>
    z
      .object({
        token: z.string(),
        dataUrl: z.string().min(1),
      })
      .parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const casamento = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(data.dataUrl);
    if (!casamento) throw new Error("Formato de imagem inválido.");
    const tipo = casamento[1] ?? "image/jpeg";
    const bytes = Uint8Array.from(atob(casamento[2] ?? ""), (c) => c.charCodeAt(0));
    if (bytes.byteLength > 8 * 1024 * 1024) throw new Error("Imagem maior que 8 MB.");
    const extensao = (tipo.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
    const caminho = `${crypto.randomUUID()}.${extensao}`;

    const { error: erroUpload } = await supabaseAdmin.storage
      .from("banners")
      .upload(caminho, bytes, { contentType: tipo, upsert: false });
    if (erroUpload) throw new Error(erroUpload.message);

    const { data: ultimo } = await supabaseAdmin
      .from("banners")
      .select("ordem")
      .order("ordem", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { error } = await supabaseAdmin.from("banners").insert({
      url: `/api/public/banner/${caminho}`,
      ordem: (ultimo?.ordem ?? -1) + 1,
      ativo: true,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const atualizarBanner = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) =>
    z
      .object({
        token: z.string(),
        id: z.string().uuid(),
        ativo: z.boolean().optional(),
        ordem: z.number().int().min(0).optional(),
      })
      .parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const campos: { ativo?: boolean; ordem?: number } = {};
    if (data.ativo !== undefined) campos.ativo = data.ativo;
    if (data.ordem !== undefined) campos.ordem = data.ordem;
    const { error } = await supabaseAdmin.from("banners").update(campos).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const excluirBanner = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) =>
    z.object({ token: z.string(), id: z.string().uuid() }).parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: banner } = await supabaseAdmin
      .from("banners")
      .select("url")
      .eq("id", data.id)
      .maybeSingle();

    const { error } = await supabaseAdmin.from("banners").delete().eq("id", data.id);
    if (error) throw new Error(error.message);

    const caminho = banner?.url?.replace("/api/public/banner/", "");
    if (caminho) await supabaseAdmin.storage.from("banners").remove([caminho]);
    return { ok: true };
  });
