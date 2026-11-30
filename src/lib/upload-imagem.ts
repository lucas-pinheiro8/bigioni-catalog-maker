import { supabase } from "@/integrations/supabase/client";
import { criarUploadAssinado } from "./admin.functions";

const QUALIDADE = 0.85;

/** Reduz a imagem no navegador (fotos de celular têm 4–12 MB) e converte para JPEG. */
export async function comprimirImagem(arquivo: File, larguraMaxima: number): Promise<Blob> {
  if (!arquivo.type.startsWith("image/"))
    throw new Error("O arquivo precisa ser uma imagem (JPG, PNG ou WEBP).");
  const bitmap = await createImageBitmap(arquivo).catch(() => {
    throw new Error("Não foi possível ler a imagem. Tente salvar como JPG e enviar de novo.");
  });
  const escala = Math.min(1, larguraMaxima / bitmap.width);
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);

  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível preparar a imagem.");
  ctx.fillStyle = "#fff"; // PNG transparente vira fundo branco
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALIDADE),
  );
  if (!blob) throw new Error("Não foi possível compactar a imagem.");
  return blob;
}

/**
 * Comprime e envia direto ao Supabase Storage usando uma URL assinada pelo servidor.
 * Retorna a URL pública da imagem.
 */
export async function enviarImagem(
  token: string,
  bucket: "produtos" | "banners",
  arquivo: File,
  larguraMaxima: number,
): Promise<string> {
  const blob = await comprimirImagem(arquivo, larguraMaxima);
  const { caminho, tokenUpload, urlPublica } = await criarUploadAssinado({
    data: { token, bucket, tipo: "image/jpeg" },
  });
  const { error } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(caminho, tokenUpload, blob, { contentType: "image/jpeg" });
  if (error) throw new Error(error.message);
  return urlPublica;
}
