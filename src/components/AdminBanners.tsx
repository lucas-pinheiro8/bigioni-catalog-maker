import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Smartphone, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { bannersQueryKey } from "@/lib/banners";
import {
  adicionarBanner,
  atualizarBanner,
  excluirBanner,
  listarBannersAdmin,
} from "@/lib/banners.functions";
import { enviarImagem } from "@/lib/upload-imagem";

const LARGURA_DESKTOP = 2400;
const LARGURA_MOBILE = 1200;

export function AdminBanners({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const [enviando, setEnviando] = useState(false);
  const envioEmAndamento = useRef(false);
  const [ocupados, setOcupados] = useState<Record<string, boolean>>({});
  const ocupadosRef = useRef(new Set<string>());
  const [erro, setErro] = useState<string | null>(null);

  const { data: banners, isLoading } = useQuery({
    queryKey: bannersQueryKey(true),
    queryFn: () => listarBannersAdmin({ data: { token } }),
  });

  async function atualizarLista() {
    await queryClient.invalidateQueries({ queryKey: ["banners"] });
  }

  function marcar(id: string, valor: boolean) {
    if (valor) ocupadosRef.current.add(id);
    else ocupadosRef.current.delete(id);
    setOcupados((atual) => ({ ...atual, [id]: valor }));
  }

  async function enviar(arquivos: FileList | null) {
    if (!arquivos || arquivos.length === 0 || envioEmAndamento.current) return;
    envioEmAndamento.current = true;
    setEnviando(true);
    setErro(null);
    try {
      for (const arquivo of [...arquivos]) {
        const url = await enviarImagem(token, "banners", arquivo, LARGURA_DESKTOP);
        await adicionarBanner({ data: { token, url } });
      }
      await atualizarLista();
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível enviar a imagem: ${e.message}`
          : "Não foi possível enviar a imagem. Tente novamente.",
      );
    } finally {
      envioEmAndamento.current = false;
      setEnviando(false);
    }
  }

  async function mover(indice: number, direcao: -1 | 1) {
    if (!banners) return;
    const alvo = banners[indice + direcao];
    const atual = banners[indice];
    if (!alvo || !atual || ocupadosRef.current.has(atual.id) || ocupadosRef.current.has(alvo.id))
      return;
    marcar(atual.id, true);
    marcar(alvo.id, true);
    setErro(null);
    try {
      await atualizarBanner({ data: { token, id: atual.id, ordem: alvo.ordem } });
      await atualizarBanner({ data: { token, id: alvo.id, ordem: atual.ordem } });
      await atualizarLista();
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível reordenar: ${e.message}`
          : "Não foi possível reordenar.",
      );
    } finally {
      marcar(atual.id, false);
      marcar(alvo.id, false);
    }
  }

  async function alternar(id: string, ativo: boolean) {
    if (ocupadosRef.current.has(id)) return;
    marcar(id, true);
    setErro(null);
    try {
      await atualizarBanner({ data: { token, id, ativo } });
      await atualizarLista();
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível atualizar: ${e.message}`
          : "Não foi possível atualizar.",
      );
    } finally {
      marcar(id, false);
    }
  }

  async function definirMobile(id: string, arquivo: File | null) {
    if (ocupadosRef.current.has(id)) return;
    marcar(id, true);
    setErro(null);
    try {
      const url_mobile = arquivo
        ? await enviarImagem(token, "banners", arquivo, LARGURA_MOBILE)
        : null;
      await atualizarBanner({ data: { token, id, url_mobile } });
      await atualizarLista();
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível salvar a versão de celular: ${e.message}`
          : "Erro ao salvar.",
      );
    } finally {
      marcar(id, false);
    }
  }

  async function remover(id: string) {
    if (ocupadosRef.current.has(id)) return;
    if (!window.confirm("Remover esta imagem do banner?")) return;
    if (ocupadosRef.current.has(id)) return;
    marcar(id, true);
    setErro(null);
    try {
      await excluirBanner({ data: { token, id } });
      await atualizarLista();
    } catch (e) {
      setErro(
        e instanceof Error ? `Não foi possível remover: ${e.message}` : "Não foi possível remover.",
      );
    } finally {
      marcar(id, false);
    }
  }

  return (
    <section className="mt-12 rounded-xl border border-border bg-card p-5">
      <h2 className="font-serif text-2xl text-foreground">Banner</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Imagens de destaque no topo do catálogo. A altura do banner acompanha a imagem, então nada é
        cortado. <strong>Computador:</strong> 1920 × 600 px (paisagem).{" "}
        <strong>Celular (opcional):</strong> 1080 × 1080 px (quadrada) — sem ela, o celular mostra a
        versão do computador em tamanho menor. As imagens são compactadas automaticamente antes do
        envio.
      </p>

      <div className="mt-4">
        <Label htmlFor="banner-upload">Enviar nova imagem</Label>
        <Input
          id="banner-upload"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={enviando}
          aria-busy={enviando}
          className="mt-1.5"
          onChange={(e) => {
            void enviar(e.target.files);
            e.target.value = "";
          }}
        />
        {enviando ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Enviando imagem...
          </p>
        ) : null}
        {erro ? <p className="mt-2 text-sm text-destructive">{erro}</p> : null}
      </div>

      <div className="mt-5 space-y-3">
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : null}
        {!isLoading && (banners?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma imagem cadastrada no banner.</p>
        ) : null}
        {banners?.map((banner, indice) => {
          const ocupado = ocupados[banner.id] === true;
          return (
            <div
              key={banner.id}
              aria-busy={ocupado}
              className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border p-3 transition-opacity ${
                ocupado ? "opacity-60" : ""
              }`}
            >
              <img
                src={banner.url}
                alt={`Imagem ${indice + 1} do banner`}
                className="h-14 w-28 shrink-0 rounded object-cover"
              />
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`banner-ativo-${banner.id}`}
                    checked={banner.ativo}
                    disabled={ocupado}
                    onCheckedChange={(v) => void alternar(banner.id, v === true)}
                  />
                  <Label htmlFor={`banner-ativo-${banner.id}`} className="text-sm">
                    {banner.ativo ? "Ativa" : "Pausada"}
                  </Label>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {banner.url_mobile ? (
                    <>
                      <img
                        src={banner.url_mobile}
                        alt=""
                        className="h-10 w-10 rounded object-cover"
                      />
                      <span>Versão celular</span>
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => void definirMobile(banner.id, null)}
                        className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
                      >
                        <X className="h-3 w-3" /> remover
                      </button>
                    </>
                  ) : (
                    <label className="inline-flex cursor-pointer items-center gap-1 underline-offset-2 hover:underline">
                      <Smartphone className="h-3.5 w-3.5" /> Adicionar versão para celular
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={ocupado}
                        onChange={(e) => {
                          const arquivo = e.target.files?.[0];
                          if (arquivo) void definirMobile(banner.id, arquivo);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Mover para cima"
                  disabled={indice === 0 || ocupado}
                  onClick={() => void mover(indice, -1)}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Mover para baixo"
                  disabled={indice === (banners.length ?? 1) - 1 || ocupado}
                  onClick={() => void mover(indice, 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={ocupado ? "Processando imagem" : "Remover"}
                  disabled={ocupado}
                  onClick={() => void remover(banner.id)}
                >
                  {ocupado ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 text-destructive" />
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
