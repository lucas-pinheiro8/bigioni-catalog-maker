import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Copy, Download, Loader2, MessageCircle, Monitor, Share2 } from "lucide-react";
import { Pagina } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { moeda, pares } from "@/lib/formato";
import { gerarPdfPedido, nomeArquivoPedido } from "@/lib/pdf-pedido";
import { usePedido, type MarcaPropria } from "@/lib/pedido-store";
import { salvarPedido, type PedidoSalvo } from "@/lib/pedidos.functions";
import { ehCelular, linkWhatsApp, montarMensagem } from "@/lib/whatsapp";
import { WHATSAPP_COMERCIAL } from "@/lib/empresa";
import type { DadosCliente, ItemPedido } from "@/lib/tipos";

export const Route = createFileRoute("/pedido/confirmacao")({
  head: () => ({
    meta: [{ title: "Enviar pedido — Bigioni Atacado" }, { name: "robots", content: "noindex" }],
  }),
  component: ConfirmacaoPage,
});

interface Rascunho {
  itens: ItemPedido[];
  cliente: DadosCliente;
  marca: MarcaPropria;
  totalPares: number;
  totalGeral: number;
}

const CHAVE_ENVIADO = "bigioni:pedido:enviado";

function ConfirmacaoPage() {
  const { itens, cliente, marca, totalPares, totalGeral, pronto, limparPedido } = usePedido();
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [salvo, setSalvo] = useState<PedidoSalvo | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [podeCompartilhar, setPodeCompartilhar] = useState(false);
  const [celular, setCelular] = useState(true);

  // Congela o pedido nesta tela (o carrinho é esvaziado depois do envio).
  useEffect(() => {
    if (!pronto) return;
    if (!salvo) {
      try {
        const anterior = window.sessionStorage.getItem(CHAVE_ENVIADO);
        if (anterior && itens.length === 0) {
          setSalvo(JSON.parse(anterior) as PedidoSalvo);
          return;
        }
      } catch {
        /* ignora */
      }
    }
    if (rascunho || itens.length === 0) return;
    setRascunho({ itens, cliente, marca, totalPares, totalGeral });
  }, [pronto, rascunho, salvo, itens, cliente, marca, totalPares, totalGeral]);

  useEffect(() => {
    setCelular(ehCelular());
    try {
      const teste = new File(["x"], "teste.pdf", { type: "application/pdf" });
      setPodeCompartilhar(ehCelular() && !!navigator.canShare?.({ files: [teste] }));
    } catch {
      setPodeCompartilhar(false);
    }
  }, []);

  const linkPedido = salvo ? `${window.location.origin}/p/${salvo.id}` : "";

  async function registrar(): Promise<PedidoSalvo> {
    if (salvo) return salvo;
    if (!rascunho) throw new Error("Pedido vazio.");
    const resultado = await salvarPedido({
      data: {
        cliente: rascunho.cliente,
        marca: rascunho.marca,
        itens: rascunho.itens.map((i) => ({
          produtoId: i.produtoId,
          cor: i.cor,
          quantidades: i.quantidades,
        })),
      },
    });
    setSalvo(resultado);
    try {
      window.sessionStorage.setItem(CHAVE_ENVIADO, JSON.stringify(resultado));
    } catch {
      /* ignora */
    }
    limparPedido();
    return resultado;
  }

  async function enviarWhatsApp(destino: "auto" | "app" = "auto") {
    setErro(null);
    // No computador, abre a aba já no clique (senão o navegador bloqueia como pop-up).
    const novaAba = !celular && destino === "auto" ? window.open("about:blank", "_blank") : null;
    setEnviando(true);
    try {
      const pedido = await registrar();
      const url = linkWhatsApp(
        WHATSAPP_COMERCIAL,
        montarMensagem(pedido, `${window.location.origin}/p/${pedido.id}`),
        destino,
      );
      if (novaAba) novaAba.location.href = url;
      else window.location.href = url;
    } catch (e) {
      novaAba?.close();
      setErro(e instanceof Error ? e.message : "Não foi possível enviar. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  async function arquivoPdf(): Promise<File> {
    const base = salvo ?? rascunho;
    if (!base) throw new Error("Pedido vazio.");
    const blob = await gerarPdfPedido({
      itens: base.itens,
      cliente: base.cliente,
      marca: base.marca,
      numero: salvo?.numero,
      data: salvo ? new Date(salvo.criadoEm) : undefined,
    });
    return new File([blob], nomeArquivoPedido(base.cliente, salvo?.numero), {
      type: "application/pdf",
    });
  }

  async function baixarPdf() {
    setGerandoPdf(true);
    setErro(null);
    try {
      const arquivo = await arquivoPdf();
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement("a");
      link.href = url;
      link.download = arquivo.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setErro("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setGerandoPdf(false);
    }
  }

  async function compartilharPdf() {
    setGerandoPdf(true);
    setErro(null);
    try {
      const arquivo = await arquivoPdf();
      await navigator.share({ files: [arquivo], title: "Pedido Bigioni" });
    } catch (e) {
      if ((e as DOMException)?.name !== "AbortError") {
        setErro("Não foi possível compartilhar. Use o botão Baixar PDF.");
      }
    } finally {
      setGerandoPdf(false);
    }
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(linkPedido);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      /* ignora */
    }
  }

  const resumo = salvo ?? rascunho;

  if (!pronto) {
    return (
      <Pagina>
        <div className="flex justify-center py-24 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </Pagina>
    );
  }

  if (!resumo) {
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
        <h1 className="font-serif text-3xl text-foreground sm:text-4xl">
          {salvo ? `Pedido #${salvo.numero} registrado` : "Pedido pronto"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {resumo.cliente.razaoSocial} · {pares(resumo.totalPares)} · {moeda(resumo.totalGeral)}
        </p>

        <div className="mt-8 rounded-2xl border border-caramelo/60 bg-caramelo/10 p-6">
          {salvo ? (
            <>
              <p className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <Check className="h-4 w-4" /> O resumo e o link do pedido foram preparados no
                WhatsApp.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Confira se a mensagem foi <strong>enviada</strong> na conversa. Se a janela não
                abriu, use o botão abaixo.
              </p>
            </>
          ) : (
            <>
              <h2 className="font-serif text-2xl text-foreground">Enviar para o comercial</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                O WhatsApp vai abrir com o resumo do pedido e um link para o pedido completo em PDF.
                É só apertar enviar.
              </p>
            </>
          )}

          <Button
            onClick={() => void enviarWhatsApp()}
            disabled={enviando}
            size="lg"
            className="mt-5 h-14 w-full text-base sm:w-auto sm:px-10"
          >
            {enviando ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <MessageCircle className="mr-2 h-5 w-5" />
            )}
            {enviando
              ? "Registrando pedido..."
              : salvo
                ? "Abrir WhatsApp novamente"
                : "Enviar pelo WhatsApp"}
          </Button>

          {!celular ? (
            <button
              type="button"
              onClick={() => void enviarWhatsApp("app")}
              disabled={enviando}
              className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:underline"
            >
              <Monitor className="h-3.5 w-3.5" /> Usa o aplicativo do WhatsApp no computador? Abrir
              no app
            </button>
          ) : null}

          {erro ? <p className="mt-3 text-sm text-destructive">{erro}</p> : null}

          {salvo ? (
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg bg-background/70 p-3 text-sm">
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{linkPedido}</span>
              <Button variant="outline" size="sm" onClick={() => void copiarLink()}>
                {copiado ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
                {copiado ? "Copiado" : "Copiar link"}
              </Button>
            </div>
          ) : null}
        </div>

        <div className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="font-medium text-foreground">Quer o PDF como arquivo?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Opcional: baixe uma cópia para você ou para anexar manualmente.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button
              onClick={() => void baixarPdf()}
              disabled={gerandoPdf}
              variant="outline"
              className="h-11"
            >
              <Download className="mr-2 h-4 w-4" />
              {gerandoPdf ? "Gerando PDF..." : "Baixar PDF"}
            </Button>
            {podeCompartilhar ? (
              <Button
                onClick={() => void compartilharPdf()}
                disabled={gerandoPdf}
                variant="outline"
                className="h-11"
              >
                <Share2 className="mr-2 h-4 w-4" /> Compartilhar PDF
              </Button>
            ) : null}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
          {!salvo ? (
            <Button asChild variant="outline" className="h-12 text-base sm:h-10 sm:text-sm">
              <Link to="/pedido/dados">Revisar dados</Link>
            </Button>
          ) : (
            <span />
          )}
          <Button asChild variant="ghost" className="h-12 text-base sm:h-10 sm:text-sm">
            <Link
              to="/"
              onClick={() => {
                try {
                  window.sessionStorage.removeItem(CHAVE_ENVIADO);
                } catch {
                  /* ignora */
                }
              }}
            >
              {salvo ? "Fazer novo pedido" : "Voltar ao catálogo"}
            </Link>
          </Button>
        </div>
      </div>
    </Pagina>
  );
}
