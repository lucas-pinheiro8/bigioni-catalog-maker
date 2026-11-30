import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Banner } from "./banners";

const esquemaToken = z.object({ token: z.string().max(200) });
const esquemaUrl = z.string().trim().url().max(500);

function urlDoBucketBanners(url: string): boolean {
  const base = (process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "").replace(
    /\/$/,
    "",
  );
  return !!base && url.startsWith(`${base}/storage/v1/object/public/banners/`);
}

export const listarBannersAdmin = createServerFn({ method: "POST" })
  .inputValidator((entrada: { token: string }) => esquemaToken.parse(entrada))
  .handler(async ({ data }): Promise<Banner[]> => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: banners, error } = await supabaseAdmin
      .from("banners")
      .select("id, url, url_mobile, ordem, ativo")
      .order("ordem");
    if (error) throw new Error(error.message);
    return banners ?? [];
  });

/** Registra um banner já enviado ao storage pela URL assinada. */
export const adicionarBanner = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) =>
    z.object({ token: z.string().max(200), url: esquemaUrl }).parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    if (!urlDoBucketBanners(data.url)) throw new Error("Endereço de imagem inválido.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ultimo } = await supabaseAdmin
      .from("banners")
      .select("ordem")
      .order("ordem", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabaseAdmin.from("banners").insert({
      url: data.url,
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
        token: z.string().max(200),
        id: z.string().uuid(),
        ativo: z.boolean().optional(),
        ordem: z.number().int().min(0).optional(),
        // string = nova imagem de celular; null = remover a imagem de celular
        url_mobile: esquemaUrl.nullable().optional(),
      })
      .parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { caminhoNoBucket } = await import("./admin.functions");

    const campos: { ativo?: boolean; ordem?: number; url_mobile?: string | null } = {};
    if (data.ativo !== undefined) campos.ativo = data.ativo;
    if (data.ordem !== undefined) campos.ordem = data.ordem;

    let antigaMobile: string | null = null;
    if (data.url_mobile !== undefined) {
      if (data.url_mobile && !urlDoBucketBanners(data.url_mobile))
        throw new Error("Endereço de imagem inválido.");
      const { data: atual } = await supabaseAdmin
        .from("banners")
        .select("url_mobile")
        .eq("id", data.id)
        .maybeSingle();
      antigaMobile = atual?.url_mobile ?? null;
      campos.url_mobile = data.url_mobile;
    }

    const { error } = await supabaseAdmin.from("banners").update(campos).eq("id", data.id);
    if (error) throw new Error(error.message);

    if (antigaMobile && antigaMobile !== data.url_mobile) {
      const caminho = caminhoNoBucket(antigaMobile, "banners");
      if (caminho) await supabaseAdmin.storage.from("banners").remove([caminho]);
    }
    return { ok: true };
  });

export const excluirBanner = createServerFn({ method: "POST" })
  .inputValidator((entrada: unknown) =>
    z.object({ token: z.string().max(200), id: z.string().uuid() }).parse(entrada),
  )
  .handler(async ({ data }) => {
    const { exigirAdmin } = await import("./admin.server");
    await exigirAdmin(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { caminhoNoBucket } = await import("./admin.functions");

    const { data: banner } = await supabaseAdmin
      .from("banners")
      .select("url, url_mobile")
      .eq("id", data.id)
      .maybeSingle();
    const { error } = await supabaseAdmin.from("banners").delete().eq("id", data.id);
    if (error) throw new Error(error.message);

    const caminhos = [banner?.url, banner?.url_mobile]
      .map((u) => (u ? caminhoNoBucket(u, "banners") : null))
      .filter((c): c is string => !!c);
    if (caminhos.length) await supabaseAdmin.storage.from("banners").remove(caminhos);
    return { ok: true };
  });
