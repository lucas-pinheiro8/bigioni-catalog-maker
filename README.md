# Bigioni Atacado — catálogo e pedidos

Catálogo online de atacado: o lojista monta o pedido por grade de tamanhos e envia ao comercial pelo
WhatsApp (resumo + link para o pedido completo e PDF). A fábrica gerencia produtos, fotos, banners e vê
os pedidos recebidos em `/admin`.

## Como funciona o envio do pedido

1. O cliente monta o pedido e preenche os dados.
2. Ao clicar em **Enviar pelo WhatsApp**, o servidor confere tudo com o banco (preços, cores, grade) e
   grava o pedido com um número (#1001, #1002...).
3. Abre o WhatsApp do comercial já com o resumo e um link `/p/<código>`. No computador vai direto
   para o WhatsApp Web; no celular, abre o aplicativo.
4. O comercial abre o link e baixa o PDF ou imprime. Os pedidos também aparecem no painel.

## Colocar no ar (passo a passo)

### 1. Banco de dados (Supabase, grátis)
1. Crie uma conta em https://supabase.com e um projeto novo (região **South America (São Paulo)**).
2. Vá em **SQL Editor**, cole o conteúdo de `supabase/setup.sql` e clique em **Run**.
3. Em **Project Settings → API Keys**, copie a URL do projeto, a *publishable key* e a *secret key*.

> No plano grátis o Supabase pausa projetos sem nenhum acesso por 7 dias. Com o catálogo sendo usado,
> isso não acontece; se pausar, é só clicar em *Resume project* no painel do Supabase.

### 2. Logos
Coloque em `public/marca/`:
- `logo-bigioni-claro.png` — versão clara, para o cabeçalho preto
- `logo-bigioni-escuro.png` — versão escura, para o rodapé e o PDF (precisa ser PNG)

### 3. Hospedagem
Importe o repositório na Vercel (ou outra hospedagem compatível com Nitro), sem mudar os comandos
de build, e cadastre as variáveis de `.env.example` em **Settings → Environment Variables**.

> **Atenção:** o plano grátis (Hobby) da Vercel é só para uso pessoal e não comercial. Para o site de
> uma empresa, os termos pedem o plano Pro. Alternativa gratuita que permite uso comercial: Cloudflare
> Workers (o código já é compatível: o Nitro detecta a plataforma no build).

### 4. Acesso ao painel
Digite `https://seu-dominio/admin` na barra de endereços. Não há link no site.
O login é bloqueado por 15 minutos após 5 senhas erradas. Trocar `ADMIN_SENHA` desconecta todo mundo.

## Desenvolvimento

```bash
npm install
cp .env.example .env   # e preencha
npm run dev
```

Comandos úteis: `npm run build`, `npm run typecheck`, `npm run lint`.
