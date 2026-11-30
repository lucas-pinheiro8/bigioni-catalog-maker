# Notas para quem for mexer no código

- Stack: TanStack Start (React 19) + Tailwind 4 + Supabase. Build com Vite + Nitro.
- Banco: `supabase/setup.sql` é a fonte da verdade. Mudou o banco? Atualize o SQL e `src/integrations/supabase/types.ts`.
- `src/integrations/supabase/client.server.ts` usa a chave secreta: só importar dentro de handlers de servidor (`await import(...)`).
- Toda ação do painel passa por `exigirAdmin(token)` no servidor. Nunca confie em preço vindo do navegador: `salvarPedido` recalcula tudo com os dados do banco.
