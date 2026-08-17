# Catálogo B2B Bigioni — Pedidos em PDF

Site público de catálogo atacadista de calçados de couro, sem login para o lojista, com montagem de pedido por grade de tamanhos, geração de PDF e envio por WhatsApp. Painel admin protegido por senha única.

## Estrutura de páginas

- `/` — Catálogo: grade de cards (foto de capa, categoria, referência, nome, preço/par), busca por referência, filtros de categoria, cor e faixa de preço, e selo "X pares adicionados" quando o produto já está no pedido.
- `/produto/$referencia` — Galeria por cor (cada cor tem suas próprias fotos), seletor de cor, chips de tamanho que abrem o controle de quantidade só quando selecionados, total de pares e valor em tempo real, botão "Adicionar ao pedido".
- `/pedido` — Itens agrupados por produto+cor com foto da cor, grade editável em chips, remover item, checkbox "Usar marca/caixa própria do cliente" com instruções em texto livre, total geral.
- `/pedido/dados` — Formulário do comprador: razão social, CNPJ, e-mail, telefone, CEP com preenchimento automático de rua/bairro/cidade/UF (ViaCEP, gratuita), número/complemento, observações. Validação com Zod (CNPJ, e-mail, CEP).
- `/pedido/confirmacao` — Botões "Baixar PDF" e "Enviar via WhatsApp", com aviso curto explicando que o PDF baixado precisa ser anexado manualmente na conversa.
- `/admin` — Login por senha e, depois, lista de produtos em tabela com edição e formulário de cadastro.

## PDF do pedido

Gerado no navegador com pdf-lib (arquivo `.pdf` real, baixável, funcionando em mobile — sem depender de impressão do navegador), reproduzindo o layout da folha de pedido enviada:

- Cabeçalho: bloco da logo Bigioni à esquerda e, à direita, os dados do comprador (razão social, CNPJ, IE, endereço, nº, bairro, cidade/UF, CEP, e-mail).
- Tabela com uma linha por produto+cor: REFERÊNCIA, COURO, COR, SOLADO, colunas de tamanho 35–45 com as quantidades, TOTAL PRS, PREÇO, TOTAL.
- Linhas em branco no fim da tabela, como na folha original.
- Linha de "Caixa marca do cliente" quando a opção estiver marcada.
- Bloco inferior com DATA DO PEDIDO preenchida e ATENDIMENTO, VOLUMES, NOTA e ENTREGA em branco para o comercial preencher à mão.
- Rodapé com TOTAL PRS e TOTAL VALOR.


WhatsApp: link `wa.me/5516999999049` com mensagem curta de aviso (ex: "Olá, segue em anexo meu pedido em PDF."); a tela de confirmação reforça visualmente antes do clique que o cliente deve anexar o PDF baixado à conversa.

## Painel administrativo

- Senha única compartilhada, validada em server function (a senha fica como secret no servidor, nunca no bundle). Sessão mantida no navegador enquanto o cliente estiver aberto, com token assinado — não pede senha de novo ao navegar.
- Tabela de produtos com edição de referência, nome, categoria, preço, couro, solado, faixa de tamanhos.
- Cadastro de produto com múltiplas cores, cada cor com upload das suas próprias fotos (armazenadas no Lovable Cloud Storage, bucket público de imagens).

## Direção visual

Paleta terrosa (marrom couro, caramelo, preto suave) sobre fundo neutro claro (bege papel), definida como tokens semânticos. Títulos em serifada com personalidade, dados e tabelas em sans-serif de alta legibilidade. Mobile-first: cards em coluna única, chips de tamanho com área de toque confortável, tabelas do pedido convertidas em blocos empilhados no celular.

## Detalhes técnicos

- Backend: Lovable Cloud (banco + storage). Tabelas: `produtos` (referência única, nome, categoria, couro, solado, tamanho_min/max, preço, ativo), `produto_cores` (produto_id, nome da cor, ordem) e `produto_fotos` (cor_id, url, ordem). Leitura pública via política `anon` SELECT; escrita apenas por server functions do admin usando a chave de serviço, após validar a senha.
- Pedido em andamento persistido em localStorage (sem conta de cliente), com hidratação após montagem para evitar mismatch de SSR.
- CEP via ViaCEP (`viacep.com.br`), gratuita e sem chave.
- Sem checkout, sem frete, sem login de cliente, sem cupons, sem avaliações.

## Logo e fotos

- A logo enviada (marca "d" + BIGIONI) vai para o CDN do projeto e é usada em alta nitidez no cabeçalho do site e no PDF (versão em bloco escuro no PDF, como na folha original).
- Catálogo inicial com produtos de exemplo (referências, couro, solado e preços no estilo da folha: Braga Inj, Turim, Vicenza, Oregon, Lorenzo) e fotos de sapatos sociais de couro obtidas de bancos de imagem livres, escolhidas para bater com a descrição de cada cor — preto, whisky e mouro cada um com sua própria foto. Você troca tudo pelo painel admin quando tiver as fotos reais.

