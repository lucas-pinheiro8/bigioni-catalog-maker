import { supabase } from "@/integrations/supabase/client";

export interface Banner {
  id: string;
  url: string;
  ordem: number;
  ativo: boolean;
}

export const bannersQueryKey = (incluirInativos = false) => ["banners", incluirInativos] as const;

export async function listarBanners(incluirInativos = false): Promise<Banner[]> {
  let consulta = supabase.from("banners").select("id, url, ordem, ativo").order("ordem");
  if (!incluirInativos) consulta = consulta.eq("ativo", true);
  const { data, error } = await consulta;
  if (error) throw error;
  return (data ?? []) as Banner[];
}
