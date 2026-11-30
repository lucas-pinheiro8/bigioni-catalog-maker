import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Pagina } from "@/components/Layout";
import { AdminBanners } from "@/components/AdminBanners";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { produtosQueryKey } from "@/lib/catalogo";
import {
  entrarAdmin,
  excluirProduto,
  listarPedidosAdmin,
  listarProdutosAdmin,
  salvarProduto,
  validarSessaoAdmin,
} from "@/lib/admin.functions";
import { enviarImagem } from "@/lib/upload-imagem";
import { moeda } from "@/lib/formato";
import type { Produto } from "@/lib/tipos";

const CHAVE_TOKEN = "bigioni:admin:token";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel administrativo — Bigioni" },
      {
        name: "description",
        content: "Área restrita para gestão do catálogo de atacado da Bigioni.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel administrativo — Bigioni" },
      { property: "og:description", content: "Área restrita da fábrica Bigioni." },
    ],
  }),
  component: AdminPage,
});

interface CorForm {
  nome: string;
  fotos: string[];
}
interface ProdutoForm {
  id?: string;
  referencia: string;
  linha: string;
  couro: string;
  solado: string;
  tamanho_min: number;
  tamanho_max: number;
  preco: number;
  ativo: boolean;
  cores: CorForm[];
}

const VAZIO: ProdutoForm = {
  referencia: "",
  linha: "",
  couro: "",
  solado: "",
  tamanho_min: 37,
  tamanho_max: 44,
  preco: 0,
  ativo: true,
  cores: [{ nome: "", fotos: [] }],
};

function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    const guardado = window.localStorage.getItem(CHAVE_TOKEN);
    if (!guardado) {
      setVerificando(false);
      return;
    }
    validarSessaoAdmin({ data: { token: guardado } })
      .then((r) => {
        if (r.valido) setToken(guardado);
        else window.localStorage.removeItem(CHAVE_TOKEN);
      })
      .catch(() => window.localStorage.removeItem(CHAVE_TOKEN))
      .finally(() => setVerificando(false));
  }, []);

  function autenticar(novo: string) {
    window.localStorage.setItem(CHAVE_TOKEN, novo);
    setToken(novo);
  }

  function sair() {
    window.localStorage.removeItem(CHAVE_TOKEN);
    setToken(null);
  }

  return (
    <Pagina>
      <div className="mx-auto max-w-5xl px-4 py-10">
        {verificando ? (
          <div className="flex justify-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : token ? (
          <Painel token={token} onSair={sair} />
        ) : (
          <Login onEntrar={autenticar} />
        )}
      </div>
    </Pagina>
  );
}

function Login({ onEntrar }: { onEntrar: (token: string) => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await entrarAdmin({ data: { senha } });
      onEntrar(resposta.token);
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : "Senha incorreta.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={enviar}
      className="mx-auto max-w-sm rounded-xl border border-border bg-card p-6"
    >
      <h1 className="font-serif text-2xl text-foreground">Painel administrativo</h1>
      <p className="mt-1 text-sm text-muted-foreground">Acesso restrito à equipe Bigioni.</p>
      <Label htmlFor="senha" className="mt-6 block">
        Senha
      </Label>
      <Input
        id="senha"
        type="password"
        autoComplete="current-password"
        autoFocus
        className="mt-1.5"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
      />
      {erro ? <p className="mt-2 text-sm text-destructive">{erro}</p> : null}
      <Button type="submit" className="mt-5 w-full" disabled={enviando || !senha}>
        {enviando ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}

function Painel({ token, onSair }: { token: string; onSair: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ProdutoForm | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const { data: produtos, isLoading } = useQuery({
    queryKey: produtosQueryKey(true),
    queryFn: () => listarProdutosAdmin({ data: { token } }),
  });

  function editar(produto: Produto) {
    setErro(null);
    setForm({
      id: produto.id,
      referencia: produto.referencia,
      linha: produto.linha,
      couro: produto.couro,
      solado: produto.solado,
      tamanho_min: produto.tamanho_min,
      tamanho_max: produto.tamanho_max,
      preco: produto.preco,
      ativo: produto.ativo,
      cores: produto.cores.map((c) => ({ nome: c.nome, fotos: c.fotos.map((f) => f.url) })),
    });
  }

  async function salvar() {
    if (!form) return;
    setSalvando(true);
    setErro(null);
    try {
      await salvarProduto({ data: { ...form, token } });
      await queryClient.invalidateQueries({ queryKey: ["produtos"] });
      setForm(null);
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : "Não foi possível salvar.";
      if (mensagem.startsWith("Sessão expirada")) onSair();
      setErro(mensagem);
    } finally {
      setSalvando(false);
    }
  }

  async function remover(id: string) {
    if (!window.confirm("Excluir este produto do catálogo?")) return;
    try {
      await excluirProduto({ data: { token, id } });
      await queryClient.invalidateQueries({ queryKey: ["produtos"] });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível excluir.");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl text-foreground">Catálogo</h1>
        <div className="flex gap-2">
          <Button onClick={() => setForm({ ...VAZIO, cores: [{ nome: "", fotos: [] }] })}>
            <Plus className="mr-2 h-4 w-4" /> Adicionar produto
          </Button>
          <Button variant="ghost" onClick={onSair}>
            Sair
          </Button>
        </div>
      </div>

      {erro ? <p className="mt-4 text-sm text-destructive">{erro}</p> : null}

      {form ? (
        <Formulario
          form={form}
          setForm={setForm}
          onSalvar={salvar}
          onCancelar={() => setForm(null)}
          salvando={salvando}
          token={token}
        />
      ) : null}

      <div className="mt-8 space-y-3">
        {isLoading ? <p className="text-muted-foreground">Carregando...</p> : null}
        {produtos?.map((produto) => (
          <div
            key={produto.id}
            className="flex items-center gap-4 rounded-xl border border-border bg-card p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="tabular text-xs uppercase tracking-widest text-muted-foreground">
                Ref. {produto.referencia} {produto.ativo ? "" : "· inativo"}
              </p>
              <p className="font-serif text-lg text-foreground">
                {[produto.couro, produto.linha].filter(Boolean).join(" · ")}
              </p>
              <p className="tabular text-sm text-muted-foreground">
                {moeda(produto.preco)} · {produto.cores.map((c) => c.nome).join(", ")}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => editar(produto)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => remover(produto.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      <AdminBanners token={token} />
      <AdminPedidos token={token} />
    </div>
  );
}

function Formulario({
  form,
  setForm,
  onSalvar,
  onCancelar,
  salvando,
  token,
}: {
  form: ProdutoForm;
  setForm: (atualizar: (atual: ProdutoForm | null) => ProdutoForm | null) => void;
  onSalvar: () => void;
  onCancelar: () => void;
  salvando: boolean;
  token: string;
}) {
  const [enviandoFotos, setEnviandoFotos] = useState(0);
  const [erroFoto, setErroFoto] = useState<string | null>(null);
  const atualizar = (novo: ProdutoForm) => setForm(() => novo);

  async function adicionarFotos(indice: number, arquivos: FileList | null) {
    if (!arquivos || arquivos.length === 0) return;
    setErroFoto(null);
    const lista = [...arquivos].slice(0, 6);
    setEnviandoFotos((n) => n + lista.length);
    for (const arquivo of lista) {
      try {
        const url = await enviarImagem(token, "produtos", arquivo, 1600);
        // Usa a forma funcional para não perder fotos enviadas em paralelo.
        setForm((atual) =>
          atual
            ? {
                ...atual,
                cores: atual.cores.map((cor, i) =>
                  i === indice ? { ...cor, fotos: [...cor.fotos, url].slice(0, 6) } : cor,
                ),
              }
            : atual,
        );
      } catch (e) {
        setErroFoto(e instanceof Error ? e.message : "Não foi possível enviar a foto.");
      } finally {
        setEnviandoFotos((n) => n - 1);
      }
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-border bg-card p-5">
      <h2 className="font-serif text-xl text-foreground">
        {form.id ? "Editar produto" : "Novo produto"}
      </h2>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="referencia">Referência</Label>
          <Input
            id="referencia"
            className="mt-1.5"
            value={form.referencia}
            onChange={(e) => atualizar({ ...form, referencia: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="linha">Linha</Label>
          <Input
            id="linha"
            className="mt-1.5"
            placeholder="Social, Casual..."
            value={form.linha}
            onChange={(e) => atualizar({ ...form, linha: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="preco">Preço por par (R$)</Label>
          <Input
            id="preco"
            inputMode="decimal"
            className="mt-1.5"
            value={String(form.preco)}
            onChange={(e) =>
              atualizar({ ...form, preco: Number(e.target.value.replace(",", ".")) || 0 })
            }
          />
        </div>
        <div>
          <Label htmlFor="couro">Couro</Label>
          <Input
            id="couro"
            className="mt-1.5"
            value={form.couro}
            onChange={(e) => atualizar({ ...form, couro: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="solado">Solado</Label>
          <Input
            id="solado"
            className="mt-1.5"
            value={form.solado}
            onChange={(e) => atualizar({ ...form, solado: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="tmin">Tamanho inicial</Label>
          <Input
            id="tmin"
            inputMode="numeric"
            className="mt-1.5"
            value={String(form.tamanho_min)}
            onChange={(e) => atualizar({ ...form, tamanho_min: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <Label htmlFor="tmax">Tamanho final</Label>
          <Input
            id="tmax"
            inputMode="numeric"
            className="mt-1.5"
            value={String(form.tamanho_max)}
            onChange={(e) => atualizar({ ...form, tamanho_max: Number(e.target.value) || 0 })}
          />
        </div>
        <div className="flex items-center gap-2 sm:col-span-2">
          <Checkbox
            id="ativo"
            checked={form.ativo}
            onCheckedChange={(v) => atualizar({ ...form, ativo: v === true })}
          />
          <Label htmlFor="ativo">Produto ativo no catálogo</Label>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <p className="font-medium text-foreground">Cores e fotos</p>
        {form.cores.map((cor, indice) => (
          <div key={indice} className="rounded-lg border border-border p-4">
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Label htmlFor={`cor-${indice}`}>Cor</Label>
                <Input
                  id={`cor-${indice}`}
                  className="mt-1.5"
                  value={cor.nome}
                  onChange={(e) =>
                    atualizar({
                      ...form,
                      cores: form.cores.map((c, i) =>
                        i === indice ? { ...c, nome: e.target.value } : c,
                      ),
                    })
                  }
                />
              </div>
              {form.cores.length > 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    atualizar({ ...form, cores: form.cores.filter((_, i) => i !== indice) })
                  }
                >
                  <X className="h-4 w-4" />
                </Button>
              ) : null}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {cor.fotos.map((foto, i) => (
                <div key={i} className="relative">
                  <img
                    src={foto}
                    alt={`Foto ${i + 1} da cor ${cor.nome}`}
                    className="h-16 w-16 rounded object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remover foto"
                    onClick={() =>
                      atualizar({
                        ...form,
                        cores: form.cores.map((c, ci) =>
                          ci === indice ? { ...c, fotos: c.fotos.filter((_, fi) => fi !== i) } : c,
                        ),
                      })
                    }
                    className="absolute -right-1 -top-1 rounded-full bg-foreground p-0.5 text-background"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <Input
              type="file"
              accept="image/*"
              multiple
              className="mt-3"
              disabled={enviandoFotos > 0}
              onChange={(e) => {
                void adicionarFotos(indice, e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() => atualizar({ ...form, cores: [...form.cores, { nome: "", fotos: [] }] })}
        >
          <Plus className="mr-2 h-4 w-4" /> Adicionar cor
        </Button>
      </div>

      {enviandoFotos > 0 ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Enviando {enviandoFotos} foto(s)...
        </p>
      ) : null}
      {erroFoto ? <p className="mt-4 text-sm text-destructive">{erroFoto}</p> : null}

      <div className="mt-6 flex gap-3">
        <Button onClick={onSalvar} disabled={salvando || enviandoFotos > 0}>
          {salvando ? "Salvando..." : "Salvar produto"}
        </Button>
        <Button variant="ghost" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

function AdminPedidos({ token }: { token: string }) {
  const {
    data: pedidos,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["pedidos-admin"],
    queryFn: () => listarPedidosAdmin({ data: { token } }),
  });

  return (
    <section className="mt-12 rounded-xl border border-border bg-card p-5">
      <h2 className="font-serif text-2xl text-foreground">Pedidos recebidos</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Últimos 100 pedidos enviados pelo site. Clique para ver os detalhes e baixar o PDF.
      </p>
      <div className="mt-4 divide-y divide-border">
        {isLoading ? <p className="py-3 text-sm text-muted-foreground">Carregando...</p> : null}
        {error ? (
          <p className="py-3 text-sm text-destructive">Não foi possível carregar os pedidos.</p>
        ) : null}
        {!isLoading && pedidos?.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">Nenhum pedido ainda.</p>
        ) : null}
        {pedidos?.map((p) => (
          <a
            key={p.id}
            href={`/p/${p.id}`}
            target="_blank"
            rel="noreferrer"
            className="flex flex-wrap items-baseline justify-between gap-2 py-3 hover:bg-secondary/50"
          >
            <span className="font-medium text-foreground">
              #{p.numero} · {p.razaoSocial || "Sem razão social"}
              {p.cidade ? <span className="text-muted-foreground"> · {p.cidade}</span> : null}
            </span>
            <span className="tabular text-sm text-muted-foreground">
              {new Date(p.criadoEm).toLocaleString("pt-BR", {
                dateStyle: "short",
                timeStyle: "short",
              })}{" "}
              · {p.totalPares} pares · {moeda(p.totalValor)}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
