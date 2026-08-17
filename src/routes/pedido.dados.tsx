import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Pagina } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cnpjValido, mascaraCep, mascaraCnpj, mascaraTelefone, moeda } from "@/lib/formato";
import { usePedido } from "@/lib/pedido-store";
import type { DadosCliente } from "@/lib/tipos";

export const Route = createFileRoute("/pedido/dados")({
  head: () => ({
    meta: [
      { title: "Dados do lojista — Bigioni Atacado" },
      {
        name: "description",
        content: "Informe razão social, CNPJ, endereço e contato para gerar o pedido de atacado em PDF.",
      },
      { property: "og:title", content: "Dados do lojista — Bigioni Atacado" },
      {
        property: "og:description",
        content: "Preencha os dados da loja para emitir a nota de pedido em PDF.",
      },
    ],
  }),
  component: DadosPage,
});

const OBRIGATORIOS: (keyof DadosCliente)[] = [
  "razaoSocial",
  "cnpj",
  "email",
  "telefone",
  "endereco",
  "cidade",
  "uf",
];

function DadosPage() {
  const { cliente, setCliente, itens, totalPares, totalValor } = usePedido();
  const navigate = useNavigate();
  const [erros, setErros] = useState<Record<string, string>>({});

  const campo = (chave: keyof DadosCliente, valor: string) => setCliente({ ...cliente, [chave]: valor });

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const novos: Record<string, string> = {};
    OBRIGATORIOS.forEach((chave) => {
      if (!cliente[chave].trim()) novos[chave] = "Campo obrigatório.";
    });
    if (cliente.cnpj.trim() && !cnpjValido(cliente.cnpj)) novos["cnpj"] = "CNPJ inválido.";
    if (cliente.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cliente.email)) {
      novos["email"] = "E-mail inválido.";
    }
    setErros(novos);
    if (Object.keys(novos).length === 0) navigate({ to: "/pedido/confirmacao" });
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
      <form onSubmit={enviar} className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-serif text-3xl text-foreground sm:text-4xl">Dados do lojista</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Esses dados aparecem no cabeçalho da nota de pedido em PDF.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <Campo
            className="sm:col-span-2"
            id="razaoSocial"
            rotulo="Razão social / nome da loja"
            valor={cliente.razaoSocial}
            erro={erros["razaoSocial"]}
            onChange={(v) => campo("razaoSocial", v)}
          />
          <Campo
            id="cnpj"
            rotulo="CNPJ"
            valor={cliente.cnpj}
            erro={erros["cnpj"]}
            onChange={(v) => campo("cnpj", mascaraCnpj(v))}
          />
          <Campo
            id="inscricaoEstadual"
            rotulo="Inscrição estadual"
            valor={cliente.inscricaoEstadual}
            onChange={(v) => campo("inscricaoEstadual", v)}
          />
          <Campo
            id="email"
            rotulo="E-mail"
            tipo="email"
            valor={cliente.email}
            erro={erros["email"]}
            onChange={(v) => campo("email", v)}
          />
          <Campo
            id="telefone"
            rotulo="Telefone / WhatsApp"
            valor={cliente.telefone}
            erro={erros["telefone"]}
            onChange={(v) => campo("telefone", mascaraTelefone(v))}
          />
          <Campo
            id="cep"
            rotulo="CEP"
            valor={cliente.cep}
            onChange={(v) => campo("cep", mascaraCep(v))}
          />
          <Campo
            id="endereco"
            rotulo="Endereço"
            valor={cliente.endereco}
            erro={erros["endereco"]}
            onChange={(v) => campo("endereco", v)}
          />
          <Campo id="numero" rotulo="Número" valor={cliente.numero} onChange={(v) => campo("numero", v)} />
          <Campo id="bairro" rotulo="Bairro" valor={cliente.bairro} onChange={(v) => campo("bairro", v)} />
          <Campo
            id="cidade"
            rotulo="Cidade"
            valor={cliente.cidade}
            erro={erros["cidade"]}
            onChange={(v) => campo("cidade", v)}
          />
          <Campo
            id="uf"
            rotulo="UF"
            valor={cliente.uf}
            erro={erros["uf"]}
            onChange={(v) => campo("uf", v.toUpperCase().slice(0, 2))}
          />

          <div className="sm:col-span-2">
            <Label htmlFor="observacoes">Observações gerais</Label>
            <Textarea
              id="observacoes"
              rows={3}
              className="mt-1.5"
              value={cliente.observacoes}
              onChange={(e) => campo("observacoes", e.target.value)}
              placeholder="Prazo desejado, transportadora, instruções de entrega."
            />
          </div>
        </div>

        <div className="tabular mt-8 flex justify-between rounded-xl border border-border bg-card p-5 text-sm">
          <span className="text-muted-foreground">{totalPares} pares</span>
          <span className="font-semibold text-foreground">{moeda(totalValor)}</span>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button asChild variant="outline" type="button">
            <Link to="/pedido">Voltar ao pedido</Link>
          </Button>
          <Button type="submit">Gerar pedido</Button>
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
  className,
}: {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  erro?: string | undefined;
  tipo?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{rotulo}</Label>
      <Input
        id={id}
        type={tipo}
        className="mt-1.5"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(erro)}
      />
      {erro ? <p className="mt-1 text-xs text-destructive">{erro}</p> : null}
    </div>
  );
}
