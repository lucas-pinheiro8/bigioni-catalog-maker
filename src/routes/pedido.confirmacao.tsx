import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, Download, MessageCircle, Share2 } from "lucide-react";
import { Pagina } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { moeda, pares } from "@/lib/formato";
import { gerarPdfPedido, nomeArquivoPedido } from "@/lib/pdf-pedido";
import { usePedido, type MarcaPropria } from "@/lib/pedido-store";
import type { DadosCliente, ItemPedido } from "@/lib/tipos";

import { WHATSAPP_COMERCIAL as WHATSAPP } from "@/lib/empresa";

const MENSAGEM = "Olá, segue em anexo meu pedido em PDF.";

export const Route = createFileRoute("/pedido/confirmacao")({
  head: () => ({
    meta: [
      { title: "Enviar pedido em PDF — Bigioni Atacado" },
      {
        name: "description",
        content: "Compartilhe a nota de pedido em PDF direto com o comercial da Bigioni.",
      },
      { property: "og:title", content: "Enviar pedido em PDF — Bigioni Atacado" },
      {
        property: "og:description",
        content: "Gere o PDF do seu pedido de atacado e compartilhe pelo app que preferir.",
      },
    ],
  }),
  component: ConfirmacaoPage,
});

interface Pedido {
  itens: ItemPedido[];
  cliente: DadosCliente;
  marca: MarcaPropria;
  totalPares: number;
  totalGeral: number;
}

function ConfirmacaoPage() {
  const { itens, cliente, marca, totalPares, totalGeral, pronto, limparPedido } = usePedido();
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [baixado, setBaixado] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [compartilhando, setCompartilhando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [podeCompartilhar, setPodeCompartilhar] = useState(false);

  // Congela o pedido nesta tela para que ele possa ser esvaziado após o envio.
  useEffect(() => {
    if (!pronto || pedido || itens.length === 0) return;
    setPedido({ itens, cliente, marca, totalPares, totalGeral });
  }, [pronto, pedido, itens, cliente, marca, totalPares, totalGeral]);

  useEffect(() => {
    try {
      const teste = new File([new Blob(["teste"], { type: "application/pdf" })], "teste.pdf", {
        type: "application/pdf",
      });
      setPodeCompartilhar(
        typeof navigator !== "undefined" &&
          typeof navigator.canShare === "function" &&
          typeof navigator.share === "function" &&
          navigator.canShare({ files: [teste] }),
      );
    } catch {
      setPodeCompartilhar(false);
    }
  }, []);

  async function gerarArquivo(atual: Pedido): Promise<File> {
    const blob = await gerarPdfPedido({ itens: atual.itens, cliente: atual.cliente, marca: atual.marca });
    return new File([blob], nomeArquivoPedido(atual.cliente), { type: "application/pdf" });
  }

  async function baixar() {
    if (!pedido) return;
    setGerando(true);
    setErro(null);
    try {
      const arquivo = await gerarArquivo(pedido);
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement("a");
      link.href = url;
      link.download = arquivo.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setBaixado(true);
      limparPedido();
    } catch {
      setErro("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setGerando(false);
    }
  }

  async function compartilhar() {
    if (!pedido) return;
    setCompartilhando(true);
    setErro(null);
    try {
      const arquivo = await gerarArquivo(pedido);
      if (!navigator.canShare?.({ files: [arquivo] })) {
        setPodeCompartilhar(false);
        return;
      }
      await navigator.share({
        files: [arquivo],
        title: "Pedido Bigioni",
        text: "Segue meu pedido em PDF.",
      });
      limparPedido();
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return;
      setErro("Não foi possível compartilhar o pedido. Baixe o PDF e envie manualmente.");
    } finally {
      setCompartilhando(false);
    }
  }

  if (!pedido) {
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
          {pedido.cliente.razaoSocial} · {pares(pedido.totalPares)} · {moeda(pedido.totalGeral)}
        </p>

        {podeCompartilhar ? (
          <div className="mt-8 rounded-2xl border border-caramelo/60 bg-caramelo/10 p-6">
            <h2 className="font-serif text-2xl text-foreground">Enviar pedido</h2>
            <Button
              onClick={compartilhar}
              disabled={compartilhando}
              size="lg"
              className="mt-5 h-14 w-full text-base sm:w-auto sm:px-10"
            >
              <Share2 className="mr-2 h-5 w-5" />
              {compartilhando ? "Preparando PDF..." : "Compartilhar pedido"}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              Ideal para celular, ou computador com WhatsApp instalado.
            </p>
            {erro ? <p className="mt-3 text-sm text-destructive">{erro}</p> : null}

            <div className="mt-6 border-t border-border/60 pt-4">
              <p className="text-sm text-muted-foreground">
                Se preferir, baixe o PDF e envie manualmente para o WhatsApp.
              </p>
              <Button
                onClick={baixar}
                disabled={gerando}
                variant="outline"
                className="mt-3 h-11 w-full sm:w-auto"
              >
                <Download className="mr-2 h-4 w-4" />
                {gerando ? "Gerando PDF..." : "Baixar PDF"}
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                Baixe o arquivo, abra o WhatsApp Web e anexe pelo clipe da conversa.
              </p>
              {baixado ? (
                <p className="mt-3 inline-flex items-center gap-2 text-sm text-foreground">
                  <Check className="h-4 w-4" /> PDF baixado.
                </p>
              ) : null}
            </div>
          </div>
        ) : (
          <ol className="mt-8 space-y-5">
            <li className="rounded-xl border border-border bg-card p-5">
              <p className="tabular text-xs uppercase tracking-widest text-muted-foreground">Passo 1</p>
              <h2 className="mt-1 font-serif text-xl text-foreground">Baixe o PDF do pedido</h2>
              <Button
                onClick={baixar}
                disabled={gerando}
                className="mt-4 h-12 w-full text-base sm:h-10 sm:w-auto sm:text-sm"
              >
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
        )}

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
