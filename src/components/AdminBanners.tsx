import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { bannersQueryKey, listarBanners } from "@/lib/banners";
import { adicionarBanner, atualizarBanner, excluirBanner } from "@/lib/banners.functions";

const LARGURA_MAXIMA = 1920;
const QUALIDADE = 0.8;

async function comprimirImagem(arquivo: File): Promise<string> {
  const dataUrlOriginal = await new Promise<string>((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });

  try {
    const imagem = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.src = dataUrlOriginal;
    });

    const escala = Math.min(1, LARGURA_MAXIMA / imagem.naturalWidth);
    const largura = Math.round(imagem.naturalWidth * escala);
    const altura = Math.round(imagem.naturalHeight * escala);

    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrlOriginal;
    ctx.drawImage(imagem, 0, 0, largura, altura);
    const comprimido = canvas.toDataURL("image/jpeg", QUALIDADE);
    return comprimido.length < dataUrlOriginal.length ? comprimido : dataUrlOriginal;
  } catch {
    return dataUrlOriginal;
  }
}

export function AdminBanners({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const [enviando, setEnviando] = useState(false);
  const [ocupados, setOcupados] = useState<Record<string, boolean>>({});
  const [erro, setErro] = useState<string | null>(null);

  const { data: banners, isLoading } = useQuery({
    queryKey: bannersQueryKey(true),
    queryFn: () => listarBanners(true),
  });

  async function atualizarLista() {
    await queryClient.invalidateQueries({ queryKey: ["banners"] });
  }

  function marcar(id: string, valor: boolean) {
    setOcupados((atual) => ({ ...atual, [id]: valor }));
  }

  async function enviar(arquivos: FileList | null) {
    if (!arquivos || arquivos.length === 0 || enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      for (const arquivo of [...arquivos]) {
        const dataUrl = await comprimirImagem(arquivo);
        await adicionarBanner({ data: { token, dataUrl } });
      }
      await atualizarLista();
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível enviar a imagem: ${e.message}`
          : "Não foi possível enviar a imagem. Tente novamente.",
      );
    } finally {
      setEnviando(false);
    }
  }

  async function mover(indice: number, direcao: -1 | 1) {
    if (!banners) return;
    const alvo = banners[indice + direcao];
    const atual = banners[indice];
    if (!alvo || !atual || ocupados[atual.id] || ocupados[alvo.id]) return;
    marcar(atual.id, true);
    marcar(alvo.id, true);
    setErro(null);
    try {
      await atualizarBanner({ data: { token, id: atual.id, ordem: alvo.ordem } });
      await atualizarBanner({ data: { token, id: alvo.id, ordem: atual.ordem } });
      await atualizarLista();
    } catch (e) {
      setErro(e instanceof Error ? `Não foi possível reordenar: ${e.message}` : "Não foi possível reordenar.");
    } finally {
      marcar(atual.id, false);
      marcar(alvo.id, false);
    }
  }

  async function alternar(id: string, ativo: boolean) {
    if (ocupados[id]) return;
    marcar(id, true);
    setErro(null);
    try {
      await atualizarBanner({ data: { token, id, ativo } });
      await atualizarLista();
    } catch (e) {
      setErro(e instanceof Error ? `Não foi possível atualizar: ${e.message}` : "Não foi possível atualizar.");
    } finally {
      marcar(id, false);
    }
  }

  async function remover(id: string) {
    if (ocupados[id]) return;
    if (!window.confirm("Remover esta imagem do banner?")) return;
    marcar(id, true);
    setErro(null);
    try {
      await excluirBanner({ data: { token, id } });
      await atualizarLista();
    } catch (e) {
      setErro(e instanceof Error ? `Não foi possível remover: ${e.message}` : "Não foi possível remover.");
    } finally {
      marcar(id, false);
    }
  }

  return (
    <section className="mt-12 rounded-xl border border-border bg-card p-5">
      <h2 className="font-serif text-2xl text-foreground">Banner</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Imagens de destaque exibidas no topo do catálogo. Tamanho recomendado: 1900 × 650 px
        (paisagem alongada, JPG ou PNG até 8 MB). As imagens são reduzidas automaticamente antes do
        envio. Em celular as bordas laterais podem ser cortadas, então mantenha o essencial no
        centro da imagem.
      </p>

      <div className="mt-4">
        <Label htmlFor="banner-upload">Enviar nova imagem</Label>
        <Input
          id="banner-upload"
          type="file"
          accept="image/*"
          multiple
          disabled={enviando}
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
              className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border p-3 transition-opacity ${
                ocupado ? "opacity-60" : ""
              }`}
            >
              <img
                src={banner.url}
                alt={`Imagem ${indice + 1} do banner`}
                className="h-14 w-28 shrink-0 rounded object-cover"
              />
              <div className="flex min-w-0 items-center gap-2">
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
                  aria-label="Remover"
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
