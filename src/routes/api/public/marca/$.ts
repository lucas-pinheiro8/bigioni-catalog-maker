import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/marca/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const caminho = (params as { _splat?: string })._splat ?? "";
        if (!caminho || caminho.includes("..")) return new Response("Not found", { status: 404 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage
          .from("marcas-clientes")
          .download(caminho);
        if (error || !data) return new Response("Not found", { status: 404 });

        return new Response(await data.arrayBuffer(), {
          headers: {
            "content-type": data.type || "application/octet-stream",
            "cache-control": "private, max-age=3600",
          },
        });
      },
    },
  },
});
