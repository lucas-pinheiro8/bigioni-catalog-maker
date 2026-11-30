import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Pagina } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  apenasDigitos,
  cepValido,
  cnpjValido,
  cpfValido,
  emailValido,
  mascaraCep,
  mascaraCnpj,
  mascaraCpf,
  mascaraTelefone,
  moeda,
  nomeValido,
  pares,
  telefoneValido,
  textoValido,
  ufValida,
  UFS,
} from "@/lib/formato";
import { usePedido } from "@/lib/pedido-store";
import type { DadosCliente } from "@/lib/tipos";

export const Route = createFileRoute("/pedido/dados")({
  head: () => ({
    meta: [
      { title: "Dados do cliente — Bigioni Atacado" },
      {
        name: "description",
        content:
          "Informe razão social, CPF ou CNPJ, endereço e contato para gerar o pedido em PDF.",
      },
      { property: "og:title", content: "Dados do cliente — Bigioni Atacado" },
      {
        property: "og:description",
        content: "Preencha os dados da loja para emitir a nota de pedido em PDF.",
      },
    ],
  }),
  component: DadosPage,
});

/** Regras por campo. CPF e CNPJ são validados em conjunto (pelo menos um). */
const REGRAS: Record<keyof DadosCliente, (valor: string, dados: DadosCliente) => string | null> = {
  razaoSocial: (v) =>
    !v.trim() ? "Campo obrigatório." : !textoValido(v, 3) ? "Informe um nome válido." : null,
  cpf: (v, d) => {
    if (!v.trim()) return d.cnpj.trim() ? null : "Informe CPF ou CNPJ.";
    return cpfValido(v) ? null : "CPF inválido.";
  },
  cnpj: (v, d) => {
    if (!v.trim()) return d.cpf.trim() ? null : "Informe CPF ou CNPJ.";
    return cnpjValido(v) ? null : "CNPJ inválido.";
  },
  inscricaoEstadual: () => null,
  email: (v) => (!v.trim() ? "Campo obrigatório." : !emailValido(v) ? "E-mail inválido." : null),
  telefone: (v) =>
    !v.trim() ? "Campo obrigatório." : !telefoneValido(v) ? "Informe DDD + número válido." : null,
  cep: (v) => (!v.trim() ? "Campo obrigatório." : !cepValido(v) ? "CEP deve ter 8 dígitos." : null),
  endereco: (v) =>
    !v.trim() ? "Campo obrigatório." : !textoValido(v, 3) ? "Endereço inválido." : null,
  numero: (v) =>
    !v.trim() ? "Campo obrigatório." : !/^\d{1,6}$/.test(v.trim()) ? "Somente números." : null,
  bairro: (v) =>
    !v.trim() ? "Campo obrigatório." : !textoValido(v, 2) ? "Bairro inválido." : null,
  cidade: (v) =>
    !v.trim() ? "Campo obrigatório." : !nomeValido(v, 2) ? "Cidade não pode conter números." : null,
  uf: (v) => (!v.trim() ? "Campo obrigatório." : !ufValida(v) ? "UF inválida." : null),
};

function DadosPage() {
  const { cliente, setCliente, itens, totalPares, totalGeral } = usePedido();
  const navigate = useNavigate();
  const [erros, setErros] = useState<Partial<Record<keyof DadosCliente, string | undefined>>>({});

  const campo = (chave: keyof DadosCliente, valor: string) => {
    const atualizado = { ...cliente, [chave]: valor };
    setCliente(atualizado);
    setErros((atual) => ({
      ...atual,
      [chave]: REGRAS[chave](valor, atualizado) ?? undefined,
      ...(chave === "cpf" ? { cnpj: REGRAS.cnpj(atualizado.cnpj, atualizado) ?? undefined } : {}),
      ...(chave === "cnpj" ? { cpf: REGRAS.cpf(atualizado.cpf, atualizado) ?? undefined } : {}),
    }));
  };

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const novos: Partial<Record<keyof DadosCliente, string | undefined>> = {};
    (Object.keys(REGRAS) as (keyof DadosCliente)[]).forEach((chave) => {
      const mensagem = REGRAS[chave](cliente[chave] ?? "", cliente);
      if (mensagem) novos[chave] = mensagem;
    });
    setErros(novos);
    if (Object.keys(novos).length > 0) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    void navigate({ to: "/pedido/confirmacao" });
  }

  if (itens.length === 0) {
    return (
      <Pagina>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="text-muted-foreground">Seu pedido está vazio.</p>
          <Button asChild className="mt-6 h-12 w-full text-base sm:h-10 sm:w-auto sm:text-sm">
            <Link to="/">Ver catálogo</Link>
          </Button>
        </div>
      </Pagina>
    );
  }

  return (
    <Pagina>
      <form onSubmit={enviar} noValidate className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-serif text-3xl text-foreground sm:text-4xl">Dados do cliente</h1>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <Campo
            className="sm:col-span-2"
            id="razaoSocial"
            rotulo="Razão social / nome da loja"
            valor={cliente.razaoSocial}
            erro={erros.razaoSocial}
            onChange={(v) => campo("razaoSocial", v)}
          />
          <Campo
            id="cpf"
            rotulo="CPF"
            inputMode="numeric"
            valor={cliente.cpf}
            erro={erros.cpf}
            onChange={(v) => campo("cpf", mascaraCpf(v))}
          />
          <Campo
            id="cnpj"
            rotulo="CNPJ"
            inputMode="numeric"
            valor={cliente.cnpj}
            erro={erros.cnpj}
            onChange={(v) => campo("cnpj", mascaraCnpj(v))}
          />
          <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">
            Preencha ao menos um dos dois: CPF ou CNPJ.
          </p>
          <Campo
            id="inscricaoEstadual"
            rotulo="Inscrição estadual (opcional)"
            valor={cliente.inscricaoEstadual}
            onChange={(v) => campo("inscricaoEstadual", v)}
          />
          <Campo
            id="email"
            rotulo="E-mail"
            tipo="email"
            valor={cliente.email}
            erro={erros.email}
            onChange={(v) => campo("email", v)}
          />
          <Campo
            id="telefone"
            rotulo="Telefone / WhatsApp"
            inputMode="tel"
            valor={cliente.telefone}
            erro={erros.telefone}
            onChange={(v) => campo("telefone", mascaraTelefone(v))}
          />
          <Campo
            id="cep"
            rotulo="CEP"
            inputMode="numeric"
            valor={cliente.cep}
            erro={erros.cep}
            onChange={(v) => campo("cep", mascaraCep(v))}
          />
          <Campo
            className="sm:col-span-2"
            id="endereco"
            rotulo="Endereço"
            valor={cliente.endereco}
            erro={erros.endereco}
            onChange={(v) => campo("endereco", v)}
          />
          <Campo
            id="numero"
            rotulo="Número"
            inputMode="numeric"
            valor={cliente.numero}
            erro={erros.numero}
            onChange={(v) => campo("numero", apenasDigitos(v).slice(0, 6))}
          />
          <Campo
            id="bairro"
            rotulo="Bairro"
            valor={cliente.bairro}
            erro={erros.bairro}
            onChange={(v) => campo("bairro", v)}
          />
          <Campo
            id="cidade"
            rotulo="Cidade"
            valor={cliente.cidade}
            erro={erros.cidade}
            onChange={(v) => campo("cidade", v.replace(/\d/g, ""))}
          />
          <div>
            <Label htmlFor="uf">UF</Label>
            <select
              id="uf"
              value={cliente.uf}
              aria-invalid={Boolean(erros.uf)}
              onChange={(e) => campo("uf", e.target.value)}
              className="mt-1.5 h-12 w-full rounded-md border border-input bg-background px-3 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive sm:h-10 sm:text-sm"
            >
              <option value="">Selecione</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
            {erros.uf ? <p className="mt-1 text-xs text-destructive">{erros.uf}</p> : null}
          </div>
        </div>

        <div className="tabular mt-8 flex justify-between rounded-xl border border-border bg-card p-5 text-sm">
          <span className="text-muted-foreground">{pares(totalPares)}</span>
          <span className="font-semibold text-foreground">{moeda(totalGeral)}</span>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button
            asChild
            variant="outline"
            type="button"
            className="h-12 text-base sm:h-10 sm:text-sm"
          >
            <Link to="/pedido">Voltar ao pedido</Link>
          </Button>
          <Button type="submit" className="h-12 text-base sm:h-10 sm:text-sm">
            Finalizar pedido
          </Button>
        </div>
      </form>
    </Pagina>
  );
}

function Campo({
  id,
  rotulo,
  valor,
  onChange,
  erro,
  tipo = "text",
  inputMode,
  className,
}: {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  erro?: string | undefined;
  tipo?: string | undefined;
  inputMode?: "numeric" | "tel" | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{rotulo}</Label>
      <Input
        id={id}
        type={tipo}
        inputMode={inputMode}
        className="mt-1.5 h-12 text-base sm:h-10 sm:text-sm"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(erro)}
      />
      {erro ? <p className="mt-1 text-xs text-destructive">{erro}</p> : null}
    </div>
  );
}
