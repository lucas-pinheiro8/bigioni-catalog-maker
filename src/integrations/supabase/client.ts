import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * Cliente público (somente leitura do catálogo + envio de logo do cliente).
 * Usa a chave "publishable"/"anon", que pode ficar exposta no navegador:
 * quem protege os dados são as políticas RLS definidas em supabase/setup.sql.
 */
function criarCliente() {
  const url = import.meta.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"];
  const chave =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !chave) {
    throw new Error(
      "Faltam VITE_SUPABASE_URL e/ou VITE_SUPABASE_PUBLISHABLE_KEY nas variáveis de ambiente.",
    );
  }
  return createClient<Database>(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

let instancia: ReturnType<typeof criarCliente> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof criarCliente>, {
  get(_, prop, receiver) {
    instancia ??= criarCliente();
    return Reflect.get(instancia, prop, receiver);
  },
});
