import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AlertTriangle, Check, Download, MessageCircle } from "lucide-react";
import { Pagina } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { moeda, pares } from "@/lib/formato";
import { gerarPdfPedido, nomeArquivoPedido } from "@/lib/pdf-pedido";
import { usePedido } from "@/lib/pedido-store";

import { WHATSAPP_COMERCIAL as WHATSAPP } from "@/lib/empresa";

const MENSAGEM = "Olá, segue em anexo meu pedido em PDF.";


export const Route = createFileRoute("/pedido/confirmacao")({
  head: () => ({
    meta: [
      { title: "Baixar pedido em PDF — Bigioni Atacado" },
      {
        name: "description",
        content: "Baixe a nota de pedido em PDF e envie ao comercial da Bigioni pelo WhatsApp.",
      },
      { property: "og:title", content: "Baixar pedido em PDF — Bigioni Atacado" },
      {
        property: "og:description",
        content: "Gere o PDF do seu pedido de atacado e anexe na conversa com o comercial.",
      },
    ],
  }),
  component: ConfirmacaoPage,
});

function ConfirmacaoPage() {
  const { itens, cliente, marca, totalPares, totalValor } = usePedido();
  const [baixado, setBaixado] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function baixar() {
    setGerando(true);
    setErro(null);
    try {
      const blob = await gerarPdfPedido({ itens, cliente, marca });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = nomeArquivoPedido(cliente);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setBaixado(true);
    } catch {
      setErro("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setGerando(false);
    }
  }

  if (itens.length === 0) {
    return (
      <Pagina>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="text-muted-foreground">Seu pedido está vazio.</p>
          <Button asChild className="mt-6">
            <Link to="/">Ver catálogo</Link>
          </Button>
        </div>
      </Pagina>
    );
  }

  return (
    <Pagina>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-serif text-3xl text-foreground sm:text-4xl">Pedido pronto</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {cliente.razaoSocial} · {pares(totalPares)} · {moeda(totalValor)}
        </p>

        <ol className="mt-8 space-y-5">
          <li className="rounded-xl border border-border bg-card p-5">
            <p className="tabular text-xs uppercase tracking-widest text-muted-foreground">Passo 1</p>
            <h2 className="mt-1 font-serif text-xl text-foreground">Baixe o PDF do pedido</h2>
            <Button onClick={baixar} disabled={gerando} className="mt-4 h-12 w-full text-base sm:h-10 sm:w-auto sm:text-sm">
              <Download className="mr-2 h-4 w-4" />
              {gerando ? "Gerando PDF..." : "Baixar PDF"}
            </Button>
            {baixado ? (
              <p className="mt-3 inline-flex items-center gap-2 text-sm text-foreground">
                <Check className="h-4 w-4" /> PDF baixado. Ele está na pasta de downloads do seu aparelho.
              </p>
            ) : null}
            {erro ? <p className="mt-3 text-sm text-destructive">{erro}</p> : null}
          </li>

          <li className="rounded-xl border border-caramelo/60 bg-caramelo/10 p-5">
            <p className="tabular text-xs uppercase tracking-widest text-muted-foreground">Passo 2</p>
            <h2 className="mt-1 font-serif text-xl text-foreground">Anexe o arquivo no WhatsApp</h2>
            <p className="mt-2 inline-flex items-start gap-2 text-sm text-foreground">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                O arquivo <strong>não vai automaticamente</strong>. Ao abrir a conversa, toque no clipe
                (anexo), escolha <strong>Documento</strong> e selecione o PDF que você acabou de baixar.
              </span>
            </p>
          </li>

          <li className="rounded-xl border border-border bg-card p-5">
            <p className="tabular text-xs uppercase tracking-widest text-muted-foreground">Passo 3</p>
            <h2 className="mt-1 font-serif text-xl text-foreground">Ou abra o WhatsApp diretamente</h2>
            <p className="mt-2 text-sm text-foreground">
              Se preferir, abra o WhatsApp diretamente pelo botão abaixo e anexe o PDF na conversa.
            </p>
            {/* Link direto: abre o WhatsApp na hora, sem depender da geração do PDF */}
            <Button asChild className="mt-4">
              <a
                href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(MENSAGEM)}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Enviar via WhatsApp
              </a>
            </Button>
            {!baixado ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Lembre-se de baixar o PDF no passo 1 antes de enviar.
              </p>
            ) : null}

          </li>
        </ol>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button asChild variant="outline" className="h-12 text-base sm:h-10 sm:text-sm">
            <Link to="/pedido/dados">Revisar dados</Link>
          </Button>
          <Button asChild variant="ghost" className="h-12 text-base sm:h-10 sm:text-sm">
            <Link to="/">Voltar ao catálogo</Link>
          </Button>
        </div>
      </div>
    </Pagina>
  );
}
