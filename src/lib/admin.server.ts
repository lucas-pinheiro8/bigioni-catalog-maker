const CODIFICADOR = new TextEncoder();
const VALIDADE_MS = 1000 * 60 * 60 * 12;

function segredo(): string {
  const valor = process.env["ADMIN_SENHA"];
  if (!valor) throw new Error("Senha de administrador não configurada.");
  return valor;
}

async function assinar(dados: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    CODIFICADOR.encode(segredo()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const assinatura = await crypto.subtle.sign("HMAC", chave, CODIFICADOR.encode(dados));
  return btoa(String.fromCharCode(...new Uint8Array(assinatura)));
}

export function senhaCorreta(senha: string): boolean {
  const esperada = segredo();
  if (senha.length !== esperada.length) return false;
  let diferenca = 0;
  for (let i = 0; i < senha.length; i++) diferenca |= senha.charCodeAt(i) ^ esperada.charCodeAt(i);
  return diferenca === 0;
}

export async function gerarToken(): Promise<string> {
  const expira = String(Date.now() + VALIDADE_MS);
  return `${expira}.${await assinar(expira)}`;
}

export async function tokenValido(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [expira, assinatura] = token.split(".");
  if (!expira || !assinatura) return false;
  if (Number(expira) < Date.now()) return false;
  return (await assinar(expira)) === assinatura;
}

export async function exigirAdmin(token: string | undefined): Promise<void> {
  if (!(await tokenValido(token))) throw new Error("Acesso não autorizado. Faça login novamente.");
}
