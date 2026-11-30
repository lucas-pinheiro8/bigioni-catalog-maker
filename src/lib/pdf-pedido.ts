import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { moeda, dataHoje } from "./formato";
import {
  PRECO_CAIXA_MARCA,
  totalParesItem,
  totalValorItem,
  type DadosCliente,
  type ItemPedido,
} from "./tipos";
import type { MarcaPropria } from "./pedido-store";
import { LOGO_ESCURO } from "./logos";

const LARGURA = 842;
const ALTURA = 595;
const MARGEM = 32;
const TINTA = rgb(0.16, 0.13, 0.11);
const CINZA = rgb(0.45, 0.42, 0.4);
const LINHA = rgb(0.72, 0.69, 0.66);
const FUNDO_CABECALHO = rgb(0.93, 0.91, 0.88);

interface Contexto {
  itens: ItemPedido[];
  cliente: DadosCliente;
  marca: MarcaPropria;
  numero?: number | undefined;
  data?: Date | undefined;
}

function tamanhosUsados(itens: ItemPedido[]): number[] {
  const conjunto = new Set<number>();
  for (const item of itens) {
    for (const [tam, qtd] of Object.entries(item.quantidades)) {
      if (qtd > 0) conjunto.add(Number(tam));
    }
  }
  return [...conjunto].sort((a, b) => a - b);
}

function texto(
  page: PDFPage,
  valor: string,
  x: number,
  y: number,
  fonte: PDFFont,
  tamanho: number,
  cor = TINTA,
) {
  page.drawText(valor, { x, y, size: tamanho, font: fonte, color: cor });
}

function centralizado(
  page: PDFPage,
  valor: string,
  centro: number,
  y: number,
  fonte: PDFFont,
  tamanho: number,
  cor = TINTA,
) {
  const largura = fonte.widthOfTextAtSize(valor, tamanho);
  texto(page, valor, centro - largura / 2, y, fonte, tamanho, cor);
}

function direita(
  page: PDFPage,
  valor: string,
  fim: number,
  y: number,
  fonte: PDFFont,
  tamanho: number,
  cor = TINTA,
) {
  const largura = fonte.widthOfTextAtSize(valor, tamanho);
  texto(page, valor, fim - largura, y, fonte, tamanho, cor);
}

function cortar(valor: string, fonte: PDFFont, tamanho: number, largura: number): string {
  let saida = valor;
  while (saida.length > 1 && fonte.widthOfTextAtSize(saida, tamanho) > largura) {
    saida = saida.slice(0, -1);
  }
  return saida === valor ? valor : `${saida.slice(0, -1)}…`;
}

function urlAbsoluta(caminho: string): string {
  if (!caminho) return "";
  if (/^https?:\/\//i.test(caminho)) return caminho;
  const origem = typeof window !== "undefined" ? window.location.origin : "";
  return `${origem}${caminho}`;
}

export async function gerarPdfPedido({
  itens,
  cliente,
  marca,
  numero,
  data,
}: Contexto): Promise<Blob> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold);

  let imagemLogo = null;
  try {
    const resposta = await fetch(LOGO_ESCURO);
    if (resposta.ok) imagemLogo = await doc.embedPng(await resposta.arrayBuffer());
  } catch {
    imagemLogo = null;
  }

  const tamanhos = tamanhosUsados(itens);
  const colunaFixa = [
    { titulo: "REF.", largura: 52 },
    { titulo: "LINHA", largura: 96 },
    { titulo: "COURO", largura: 68 },
    { titulo: "COR", largura: 66 },
    { titulo: "SOLADO", largura: 66 },
  ];
  const larguraUtil = LARGURA - MARGEM * 2;
  const fixas = colunaFixa.reduce((s, c) => s + c.largura, 0);
  const finais = [
    { titulo: "PARES", largura: 42 },
    { titulo: "VLR. UNIT.", largura: 62 },
    { titulo: "TOTAL", largura: 68 },
  ];
  const larguraFinais = finais.reduce((s, c) => s + c.largura, 0);
  const larguraTamanho = tamanhos.length
    ? Math.max(18, Math.min(30, (larguraUtil - fixas - larguraFinais) / tamanhos.length))
    : 0;

  const colunas = [
    ...colunaFixa,
    ...tamanhos.map((t) => ({ titulo: String(t), largura: larguraTamanho })),
    ...finais,
  ];
  const larguraTabela = colunas.reduce((s, c) => s + c.largura, 0);

  let page = doc.addPage([LARGURA, ALTURA]);
  let y = ALTURA - MARGEM;

  const desenharCabecalho = () => {
    if (imagemLogo) {
      const alturaLogo = 54;
      const escala = alturaLogo / imagemLogo.height;
      page.drawImage(imagemLogo, {
        x: MARGEM,
        y: y - alturaLogo,
        width: imagemLogo.width * escala,
        height: alturaLogo,
      });
    } else {
      texto(page, "BIGIONI", MARGEM, y - 26, negrito, 22);
    }
    direita(
      page,
      numero ? `PEDIDO DE COMPRA Nº ${numero}` : "PEDIDO DE COMPRA",
      LARGURA - MARGEM,
      y - 24,
      negrito,
      15,
    );
    const dataTexto = data ? data.toLocaleDateString("pt-BR") : dataHoje();
    direita(page, `Data: ${dataTexto}`, LARGURA - MARGEM, y - 46, negrito, 14);
    y -= 68;
    page.drawLine({
      start: { x: MARGEM, y },
      end: { x: LARGURA - MARGEM, y },
      thickness: 1,
      color: LINHA,
    });
    y -= 16;
  };

  const desenharTituloTabela = () => {
    const altura = 18;
    page.drawRectangle({
      x: MARGEM,
      y: y - altura,
      width: larguraTabela,
      height: altura,
      color: FUNDO_CABECALHO,
    });
    let x = MARGEM;
    for (const coluna of colunas) {
      centralizado(page, coluna.titulo, x + coluna.largura / 2, y - 12.5, negrito, 7);
      x += coluna.largura;
    }
    page.drawRectangle({
      x: MARGEM,
      y: y - altura,
      width: larguraTabela,
      height: altura,
      borderColor: LINHA,
      borderWidth: 0.6,
    });
    y -= altura;
  };

  desenharCabecalho();

  // Bloco de dados do comprador
  const alturaBloco = 50;
  page.drawRectangle({
    x: MARGEM,
    y: y - alturaBloco,
    width: larguraUtil,
    height: alturaBloco,
    borderColor: LINHA,
    borderWidth: 0.6,
  });
  const linha1 = y - 15;
  const linha2 = y - 30;
  const linha3 = y - 45;
  const campo = (rotulo: string, valor: string, x: number, linhaY: number, larguraMax: number) => {
    texto(page, rotulo, x, linhaY, negrito, 7.5, CINZA);
    const deslocamento = negrito.widthOfTextAtSize(rotulo, 7.5) + 4;
    texto(
      page,
      cortar(valor || "—", regular, 8.5, larguraMax - deslocamento),
      x + deslocamento,
      linhaY,
      regular,
      8.5,
    );
  };
  campo("RAZÃO SOCIAL:", cliente.razaoSocial, MARGEM + 8, linha1, 360);
  campo("CPF:", cliente.cpf, MARGEM + 380, linha1, 150);
  campo("CNPJ:", cliente.cnpj, MARGEM + 530, linha1, 150);
  campo("I.E.:", cliente.inscricaoEstadual, MARGEM + 680, linha1, 90);
  campo(
    "ENDEREÇO:",
    [cliente.endereco, cliente.numero, cliente.bairro].filter(Boolean).join(", "),
    MARGEM + 8,
    linha2,
    420,
  );
  campo(
    "CIDADE/UF:",
    `${cliente.cidade}${cliente.uf ? ` / ${cliente.uf}` : ""}`,
    MARGEM + 440,
    linha2,
    180,
  );
  campo("CEP:", cliente.cep, MARGEM + 640, linha2, 130);
  campo("TELEFONE:", cliente.telefone, MARGEM + 8, linha3, 200);
  campo("E-MAIL:", cliente.email, MARGEM + 220, linha3, 300);

  y -= alturaBloco + 14;
  desenharTituloTabela();

  const alturaLinha = 17;
  let totalPares = 0;
  let totalValor = 0;

  for (const item of itens) {
    if (y - alturaLinha < MARGEM + 160) {
      page = doc.addPage([LARGURA, ALTURA]);
      y = ALTURA - MARGEM;
      desenharCabecalho();
      desenharTituloTabela();
    }

    const pares = totalParesItem(item);
    const valor = totalValorItem(item);
    totalPares += pares;
    totalValor += valor;

    let x = MARGEM;
    const valores: { texto: string; alinhamento: "esq" | "centro" | "dir" }[] = [
      { texto: item.referencia, alinhamento: "centro" },
      { texto: item.linha, alinhamento: "esq" },
      { texto: item.couro, alinhamento: "centro" },
      { texto: item.cor, alinhamento: "centro" },
      { texto: item.solado, alinhamento: "centro" },
      ...tamanhos.map((t) => ({
        texto: item.quantidades[String(t)] ? String(item.quantidades[String(t)]) : "",
        alinhamento: "centro" as const,
      })),
      { texto: String(pares), alinhamento: "centro" as const },
      { texto: moeda(item.preco), alinhamento: "dir" as const },
      { texto: moeda(valor), alinhamento: "dir" as const },
    ];

    valores.forEach((celula, indice) => {
      const coluna = colunas[indice]!;
      const conteudo = cortar(celula.texto, regular, 8, coluna.largura - 6);
      const baseY = y - 11.5;
      if (celula.alinhamento === "esq") texto(page, conteudo, x + 4, baseY, regular, 8);
      else if (celula.alinhamento === "dir")
        direita(page, conteudo, x + coluna.largura - 4, baseY, regular, 8);
      else centralizado(page, conteudo, x + coluna.largura / 2, baseY, regular, 8);
      x += coluna.largura;
    });

    page.drawRectangle({
      x: MARGEM,
      y: y - alturaLinha,
      width: larguraTabela,
      height: alturaLinha,
      borderColor: LINHA,
      borderWidth: 0.4,
    });
    y -= alturaLinha;
  }

  // Linha da caixa com marca do cliente (R$ 1,00 por par)
  const inicioFinaisLinha = MARGEM + larguraTabela - larguraFinais;
  const valorCaixas = marca.ativa ? totalPares * PRECO_CAIXA_MARCA : 0;
  if (marca.ativa && totalPares > 0) {
    page.drawRectangle({
      x: MARGEM,
      y: y - alturaLinha,
      width: larguraTabela,
      height: alturaLinha,
      borderColor: LINHA,
      borderWidth: 0.4,
    });
    texto(page, "CAIXA COM MARCA DO CLIENTE", MARGEM + 6, y - 11.5, regular, 8);
    centralizado(
      page,
      String(totalPares),
      inicioFinaisLinha + finais[0]!.largura / 2,
      y - 11.5,
      regular,
      8,
    );
    direita(
      page,
      moeda(PRECO_CAIXA_MARCA),
      inicioFinaisLinha + finais[0]!.largura + finais[1]!.largura - 4,
      y - 11.5,
      regular,
      8,
    );
    direita(page, moeda(valorCaixas), MARGEM + larguraTabela - 4, y - 11.5, regular, 8);
    y -= alturaLinha;
    totalValor += valorCaixas;
  }

  // Linha de totais
  page.drawRectangle({
    x: MARGEM,
    y: y - alturaLinha,
    width: larguraTabela,
    height: alturaLinha,
    color: FUNDO_CABECALHO,
    borderColor: LINHA,
    borderWidth: 0.6,
  });
  const inicioFinais = MARGEM + larguraTabela - larguraFinais;
  texto(page, "TOTAL DO PEDIDO", MARGEM + 6, y - 11.5, negrito, 8);
  centralizado(
    page,
    String(totalPares),
    inicioFinais + finais[0]!.largura / 2,
    y - 11.5,
    negrito,
    8,
  );
  direita(page, moeda(totalValor), MARGEM + larguraTabela - 4, y - 11.5, negrito, 8);
  y -= alturaLinha + 18;

  // Marca do cliente
  if (marca.ativa) {
    const alturaMarca = marca.logoUrl ? 60 : 46;
    page.drawRectangle({
      x: MARGEM,
      y: y - alturaMarca,
      width: larguraUtil,
      height: alturaMarca,
      borderColor: LINHA,
      borderWidth: 0.6,
    });
    texto(page, "MARCA / CAIXA DO CLIENTE", MARGEM + 8, y - 15, negrito, 8.5);
    texto(
      page,
      cortar(
        marca.instrucoes || "Utilizar marca e embalagem próprias do cliente.",
        regular,
        8.5,
        larguraUtil - 20,
      ),
      MARGEM + 8,
      y - 30,
      regular,
      8.5,
    );
    if (marca.logoUrl) {
      const rotulo = "LOGO ENVIADA PELO CLIENTE:";
      texto(page, rotulo, MARGEM + 8, y - 46, negrito, 8, CINZA);
      const deslocamento = negrito.widthOfTextAtSize(rotulo, 8) + 5;
      texto(
        page,
        cortar(urlAbsoluta(marca.logoUrl), regular, 8, larguraUtil - deslocamento - 20),
        MARGEM + 8 + deslocamento,
        y - 46,
        regular,
        8,
        rgb(0.15, 0.3, 0.6),
      );
    }
    y -= alturaMarca + 14;
  }

  // Campos preenchidos à mão pelo comercial — separados do corpo do pedido
  y -= 26;
  page.drawLine({
    start: { x: MARGEM, y: y + 14 },
    end: { x: LARGURA - MARGEM, y: y + 14 },
    thickness: 0.8,
    color: LINHA,
  });
  texto(page, "PREENCHIMENTO DO COMERCIAL", MARGEM, y, negrito, 7.5, CINZA);
  y -= 8;

  const alturaRodape = Math.max(58, Math.min(96, y - MARGEM));
  const rodape = ["PAGAMENTO", "PRAZO DE ENTREGA", "OBSERVAÇÕES"];
  const larguraCampo = larguraUtil / rodape.length;
  rodape.forEach((rotulo, indice) => {
    const x = MARGEM + indice * larguraCampo;
    page.drawRectangle({
      x,
      y: y - alturaRodape,
      width: larguraCampo,
      height: alturaRodape,
      borderColor: LINHA,
      borderWidth: 0.8,
    });
    texto(page, rotulo, x + 8, y - 15, negrito, 8.5, CINZA);
  });

  const bytes = await doc.save();
  return new Blob([bytes as unknown as ArrayBuffer], { type: "application/pdf" });
}

export function nomeArquivoPedido(cliente: DadosCliente, numero?: number): string {
  const base = (cliente.razaoSocial || "cliente")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  const data = new Date().toISOString().slice(0, 10);
  return `pedido-bigioni-${numero ? `${numero}-` : ""}${base}-${data}.pdf`;
}
