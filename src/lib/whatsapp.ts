import { moeda } from "./formato";
import { totalParesItem } from "./tipos";
import type { PedidoSalvo } from "./pedidos.functions";

const MAX_LINHAS_ITENS = 25;

export function ehCelular(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  // iPad moderno se identifica como Mac, mas tem tela de toque.
  return (
    /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  );
}

/** Texto que chega no WhatsApp do comercial: resumo + link para o pedido completo/PDF. */
export function montarMensagem(pedido: PedidoSalvo, link: string): string {
  const c = pedido.cliente;
  const documento = c.cnpj ? `CNPJ ${c.cnpj}` : c.cpf ? `CPF ${c.cpf}` : "";
  const linhas = [
    `*Pedido #${pedido.numero} — Bigioni Atacado*`,
    "",
    `*Cliente:* ${c.razaoSocial}`,
    documento,
    c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : "",
    c.telefone ? `Tel.: ${c.telefone}` : "",
    "",
    "*Itens:*",
    ...pedido.itens
      .slice(0, MAX_LINHAS_ITENS)
      .map((i) => `• Ref. ${i.referencia} ${i.cor} — ${totalParesItem(i)} pares`),
    pedido.itens.length > MAX_LINHAS_ITENS
      ? `• … e mais ${pedido.itens.length - MAX_LINHAS_ITENS} itens`
      : "",
    pedido.marca.ativa ? "• Caixa com marca do cliente" : "",
    "",
    `*Total:* ${pedido.totalPares} pares · ${moeda(pedido.totalGeral)}`,
    "",
    "Pedido completo e PDF:",
    link,
  ];
  return linhas.filter((l, i, arr) => l !== "" || (arr[i - 1] ?? "") !== "").join("\n");
}

/**
 * No computador abre direto o WhatsApp Web (sem a página intermediária do wa.me,
 * que era o que deixava o envio lento). No celular, o wa.me abre o app.
 */
export function linkWhatsApp(
  numero: string,
  texto: string,
  destino: "auto" | "web" | "app" = "auto",
): string {
  const t = encodeURIComponent(texto);
  const modo = destino === "auto" ? (ehCelular() ? "celular" : "web") : destino;
  if (modo === "web") return `https://web.whatsapp.com/send?phone=${numero}&text=${t}`;
  if (modo === "app") return `whatsapp://send?phone=${numero}&text=${t}`;
  return `https://wa.me/${numero}?text=${t}`;
}
