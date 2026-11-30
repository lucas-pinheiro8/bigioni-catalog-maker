/**
 * Autenticação do painel administrativo — roda SOMENTE no servidor.
 *
 * Variáveis de ambiente necessárias:
 *   ADMIN_SENHA            senha do painel (use 12+ caracteres, nada de "admin123")
 *   ADMIN_SESSION_SECRET   texto aleatório longo usado para assinar a sessão
 *                          (gere com: openssl rand -base64 32)
 */
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

const CODIFICADOR = new TextEncoder();
const VALIDADE_MS = 1000 * 60 * 60 * 12; // sessão de 12 horas
const JANELA_TENTATIVAS_MS = 1000 * 60 * 15; // 15 minutos
const MAX_FALHAS_POR_JANELA = 5;

function variavel(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável ${nome} não configurada no servidor.`);
  return valor;
}

function senhaConfigurada(): string {
  const senha = variavel("ADMIN_SENHA");
  if (senha.length < 10) throw new Error("ADMIN_SENHA muito curta: use pelo menos 10 caracteres.");
  return senha;
}

function segredoSessao(): string {
  const segredo = variavel("ADMIN_SESSION_SECRET");
  if (segredo.length < 32)
    throw new Error("ADMIN_SESSION_SECRET muito curto: use pelo menos 32 caracteres.");
  return segredo;
}

function base64Url(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function hmac(segredo: string, dados: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    CODIFICADOR.encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return base64Url(await crypto.subtle.sign("HMAC", chave, CODIFICADOR.encode(dados)));
}

/** Comparação em tempo constante (não vaza, pelo tempo de resposta, quantos caracteres batem). */
function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferenca === 0;
}

/** Compara as senhas pelos HMACs, que têm sempre o mesmo tamanho. */
async function senhaCorreta(senha: string): Promise<boolean> {
  const segredo = segredoSessao();
  const [recebida, esperada] = await Promise.all([
    hmac(segredo, senha),
    hmac(segredo, senhaConfigurada()),
  ]);
  return iguais(recebida, esperada);
}

/**
 * Identificador anônimo de quem fez a requisição (hash do IP, nunca o IP puro).
 */
export async function hashOrigem(): Promise<string> {
  const ip =
    getRequestHeader("cf-connecting-ip") ??
    getRequestHeader("x-real-ip") ??
    getRequestIP({ xForwardedFor: true }) ??
    "desconhecido";
  const sal = process.env["ADMIN_SESSION_SECRET"] ?? "bigioni";
  return (await hmac(sal, `ip:${ip}`)).slice(0, 32);
}

/** Valida a senha com limite de tentativas (5 erros a cada 15 min por IP). */
export async function entrar(senha: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const origem = await hashOrigem();
  const desde = new Date(Date.now() - JANELA_TENTATIVAS_MS).toISOString();

  const { count } = await supabaseAdmin
    .from("tentativas_login")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", origem)
    .eq("sucesso", false)
    .gte("created_at", desde);

  if ((count ?? 0) >= MAX_FALHAS_POR_JANELA) {
    throw new Error("Muitas tentativas. Aguarde 15 minutos e tente novamente.");
  }

  const ok = await senhaCorreta(senha);
  await supabaseAdmin.from("tentativas_login").insert({ ip_hash: origem, sucesso: ok });
  if (!ok) throw new Error("Senha incorreta.");
  return gerarToken();
}

async function gerarToken(): Promise<string> {
  const expira = String(Date.now() + VALIDADE_MS);
  // A assinatura inclui um "carimbo" da senha atual: trocar ADMIN_SENHA derruba todas as sessões.
  const carimbo = (await hmac(segredoSessao(), `senha:${senhaConfigurada()}`)).slice(0, 12);
  return `${expira}.${await hmac(segredoSessao(), `${expira}.${carimbo}`)}`;
}

export async function tokenValido(token: string | undefined): Promise<boolean> {
  if (!token || token.length > 200) return false;
  const [expira, assinatura] = token.split(".");
  if (!expira || !assinatura || !/^\d+$/.test(expira)) return false;
  if (Number(expira) < Date.now()) return false;
  const carimbo = (await hmac(segredoSessao(), `senha:${senhaConfigurada()}`)).slice(0, 12);
  return iguais(await hmac(segredoSessao(), `${expira}.${carimbo}`), assinatura);
}

export async function exigirAdmin(token: string | undefined): Promise<void> {
  if (!(await tokenValido(token))) throw new Error("Sessão expirada. Faça login novamente.");
}
