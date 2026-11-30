import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * Cliente com a chave secreta (service role): ignora RLS.
 * SÓ pode ser importado dentro de handlers de servidor, com
 *   const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
 * Nunca importe no topo de rotas ou de arquivos *.functions.ts.
 */
function criarClienteAdmin() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const chave = process.env["SUPABASE_SECRET_KEY"] ?? process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !chave) {
    throw new Error(
      "Faltam SUPABASE_URL e/ou SUPABASE_SECRET_KEY nas variáveis de ambiente do servidor.",
    );
  }
  return createClient<Database>(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

let instancia: ReturnType<typeof criarClienteAdmin> | undefined;

export const supabaseAdmin = new Proxy({} as ReturnType<typeof criarClienteAdmin>, {
  get(_, prop, receiver) {
    instancia ??= criarClienteAdmin();
    return Reflect.get(instancia, prop, receiver);
  },
});
