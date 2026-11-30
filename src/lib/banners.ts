import { supabase } from "@/integrations/supabase/client";

export interface Banner {
  id: string;
  url: string;
  url_mobile: string | null;
  ordem: number;
  ativo: boolean;
}

export const bannersQueryKey = (admin = false) => ["banners", admin] as const;

/** Banners ativos, para a vitrine (o RLS já esconde os inativos). */
export async function listarBanners(): Promise<Banner[]> {
  const { data, error } = await supabase
    .from("banners")
    .select("id, url, url_mobile, ordem, ativo")
    .eq("ativo", true)
    .order("ordem");
  if (error) throw error;
  return (data ?? []) as Banner[];
}
