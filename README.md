# Bigioni site

Quero criar um site de catálogo de atacado (B2B) para a Bigioni, uma fábrica de calçados de couro em Franca/SP. O site é usado pelos clientes atacadistas (lojistas) da Bigioni para montar um pedido de compra, que depois é baixado em PDF e enviado manualmente por WhatsApp para o setor comercial. Não é uma loja virtual comum — não existe pagamento online, não existe frete, não existe cadastro de cliente. Segue a especificação completa.

Regra mais importante do projeto

Não existe login para o cliente que compra. Qualquer visitante entra direto no catálogo e pode montar um pedido, sem se cadastrar ou fazer login. A única área com senha é o painel administrativo, usado pela equipe da Bigioni para gerenciar os produtos. Use Supabase (já integrado ao Lovable) para o banco de dados dos produtos e para autenticação simples do admin — não precisa de sistema de contas de usuário para os clientes.

Fluxo completo que o site precisa ter

1. Catálogo (página inicial, pública)

Grade de produtos em cards. Cada card mostra: foto de capa do produto, categoria (masculino/feminino/infantil), referência, nome do modelo, preço por par. Não precisa mostrar no card as cores, couro, solado ou tamanhos disponíveis — essas informações ficam só na página do produto, para o card não ficar poluído.

Busca por referência

Filtros por categoria, cor e faixa de preço

Indicador visual no card quando aquele produto já tem itens adicionados ao pedido em andamento (ex: "12 pares adicionados")

2. Página do produto (pública)

Galeria de fotos do produto

A foto principal muda de acordo com a cor selecionada — cada cor tem seu próprio conjunto de fotos, não é a mesma foto para todas as cores

Nome do modelo (sem repetir o número de referência no título, já que a referência aparece destacada acima)

Seletor de cor (as cores disponíveis variam por produto)

Seletor de grade de tamanhos: os tamanhos aparecem como chips clicáveis (ex: 36, 37, 38... 45). Ao clicar em um tamanho, ele fica selecionado e mostra um controle de quantidade (+/− ou input pequeno) só para aquele tamanho. Tamanhos não selecionados ficam neutros, sem input visível o tempo todo — evite uma fileira de caixinhas de input sempre abertas, isso fica visualmente poluído.

Total de pares e valor total calculados em tempo real conforme o cliente preenche as quantidades

Botão de ação direto: "Adicionar ao pedido" (evite textos como "preencha a grade")

3. Carrinho / Pedido em aberto (público)

Lista de todos os produtos adicionados, cada um mostrando: foto (da cor escolhida), referência, nome, cor, a mesma grade de tamanhos em chips (editável), total de pares e valor da linha

Opção de remover item ou editar quantidade

Checkbox opcional: "Usar marca/caixa própria do cliente" com campo de texto livre para instruções (isso é comum em pedidos de atacado de calçados — o cliente às vezes pede a caixa com a marca dele em vez da marca do fabricante)

Total geral do pedido (pares e valor)

4. Dados do cliente (público)

Formulário simples antes de gerar o pedido: nome do cliente/loja, cidade/UF, telefone de contato, observações gerais ,CNPJ obrigatório, endereço do comprador e email

5. Geração do pedido em PDF

Ao finalizar, o site gera um documento de pedido formatado em PDF, no estilo de uma nota de pedido de atacado de calçados profissional, parecido com o modelo que fábricas de calçado usam:

Cabeçalho com a logo da Bigioni e os dados fiscais da empresa (nome, CNPJ, Inscrição Estadual, endereço)

Uma tabela com uma linha por combinação de produto+cor: referência, couro, cor, solado, quantidade por tamanho (colunas de tamanho, como uma grade), total de pares daquela linha, preço unitário, total da linha

Dados do cliente preenchidos no formulário

Campo em branco para "Atendimento" (nome do vendedor), Volumes, Nota, Entrega — esses ficam em branco no PDF para o comercial preencher à mão depois, não precisam ser preenchidos pelo cliente

Rodapé com total geral de pares e valor total do pedido

O PDF deve ser gerado de verdade como arquivo baixável (.pdf), funcionando bem tanto em desktop quanto em navegador mobile — não usar apenas a função de imprimir do navegador, pois isso é inconsistente em celulares.

6. Envio para o WhatsApp do comercial

Importante entender uma limitação técnica real: o WhatsApp não permite que um site anexe arquivos automaticamente numa conversa — isso não é possível para nenhum site, por segurança do próprio WhatsApp. O fluxo correto é:

O cliente clica em "Baixar PDF" — o arquivo é baixado no aparelho dele

O cliente clica em "Enviar via WhatsApp" — isso abre uma conversa do WhatsApp (via link wa.me) já com o número do comercial e uma mensagem de texto pronta (resumo do pedido em texto)

O cliente anexa manualmente o PDF que acabou de baixar, na conversa que já abriu — leva só dois toques

Deixe essa explicação visível para o cliente na tela de confirmação (um aviso curto tipo "baixe o PDF e depois anexe na conversa que vai abrir"), para não parecer que o processo travou no meio do caminho.

7. Painel administrativo (protegido por senha)

Área separada, acessível por um botão discreto (ex: "Admin" no rodapé ou canto do header), protegida por uma senha simples de acesso — não precisa de sistema de login completo com recuperação de senha, e-mail, etc.

Depois de autenticado, o acesso deve continuar liberado enquanto navega pelo site (não pode pedir senha de novo toda vez que a pessoa sai e volta pro admin dentro da mesma sessão)

Lista de produtos cadastrados em tabela, com ação de editar cada um (referência, nome, categoria, preço, couro, solado) através de campos de edição bem desenhados — não usar inputs pequenos e feios; usar o mesmo padrão visual dos formulários do resto do site

Formulário de "Adicionar produto": referência, nome, couro, solado, faixa de tamanhos, preço, categoria, e uma cor por vez com upload de foto própria para aquela cor (permitir adicionar várias cores, cada uma com sua foto)

Como o banco é o Supabase, os produtos e fotos cadastrados devem persistir de verdade entre sessões e dispositivos diferentes (diferente de um protótipo em memória) — use Supabase Storage para as fotos

Direção visual

O site precisa passar a impressão de ser o site oficial de uma fábrica de calçados de couro estabelecida — elegante, confiável, com identidade de atelier/couro, e não parecer uma vitrine de e-commerce genérica. Use uma paleta terrosa (marrom, caramelo, preto, tons de couro) sobre fundo neutro claro. Tipografia serifada com personalidade para títulos, sans-serif limpa para dados e tabelas (o site tem bastante conteúdo tabular — grades de tamanho, listas — que precisa ficar muito legível). Coloque a logo da Bigioni de forma clara e nítida no cabeçalho (posso fornecer o arquivo da logo). Priorize um design responsivo bem cuidado para celular, já que a maioria dos clientes vai acessar o catálogo pelo telefone.

O que NÃO deve ter (para não perder tempo construindo à toa)

Sem checkout ou gateway de pagamento — o pagamento é combinado depois, fora do site

Sem cadastro/login de cliente

Sem cálculo de frete

Sem sistema de cupom, categorias de cliente especial ou preços diferenciados por cliente

Sem avaliações/reviews de produto

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6787c44c-3832-4fa3-a62b-156aec05a769).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
