-- =====================================================================
--  Bigioni Atacado — configuração completa do banco (Supabase)
--  Cole este arquivo inteiro no SQL Editor de um projeto Supabase NOVO
--  e clique em "Run". Pode rodar de novo sem problema (é idempotente).
-- =====================================================================

-- ---------- Função utilitária: updated_at automático ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- ---------- Catálogo ----------
create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  referencia text not null unique,
  linha text not null default '',
  couro text not null default '',
  solado text not null default '',
  tamanho_min integer not null default 37 check (tamanho_min between 15 and 50),
  tamanho_max integer not null default 44 check (tamanho_max between 15 and 50),
  preco numeric(10,2) not null default 0 check (preco >= 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.produto_cores (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos(id) on delete cascade,
  nome text not null,
  ordem integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.produto_fotos (
  id uuid primary key default gen_random_uuid(),
  cor_id uuid not null references public.produto_cores(id) on delete cascade,
  url text not null,
  ordem integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_cores_produto on public.produto_cores(produto_id);
create index if not exists idx_fotos_cor on public.produto_fotos(cor_id);

drop trigger if exists produtos_updated_at on public.produtos;
create trigger produtos_updated_at before update on public.produtos
for each row execute function public.set_updated_at();

-- ---------- Banners (com versão opcional para celular) ----------
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  url_mobile text,
  ordem integer not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.banners add column if not exists url_mobile text;

drop trigger if exists banners_updated_at on public.banners;
create trigger banners_updated_at before update on public.banners
for each row execute function public.set_updated_at();

-- ---------- Pedidos (gravados pelo servidor, com preços do banco) ----------
create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity (start with 1001) unique,
  cliente jsonb not null,
  marca jsonb not null default '{}'::jsonb,
  itens jsonb not null,
  total_pares integer not null,
  total_valor numeric(12,2) not null,
  origem_ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists idx_pedidos_criado on public.pedidos(created_at desc);
create index if not exists idx_pedidos_ip on public.pedidos(origem_ip_hash, created_at desc);

-- ---------- Tentativas de login no painel (anti força-bruta) ----------
create table if not exists public.tentativas_login (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  sucesso boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_tentativas_ip on public.tentativas_login(ip_hash, created_at desc);

-- ---------- Permissões (RLS) ----------
-- Visitantes (anon) só podem LER o catálogo e os banners.
-- Pedidos e tentativas de login NÃO têm política: só o servidor (service role) acessa.
alter table public.produtos         enable row level security;
alter table public.produto_cores    enable row level security;
alter table public.produto_fotos    enable row level security;
alter table public.banners          enable row level security;
alter table public.pedidos          enable row level security;
alter table public.tentativas_login enable row level security;

revoke all on public.produtos, public.produto_cores, public.produto_fotos, public.banners,
              public.pedidos, public.tentativas_login from anon, authenticated;
grant select on public.produtos, public.produto_cores, public.produto_fotos, public.banners
  to anon, authenticated;
grant all on public.produtos, public.produto_cores, public.produto_fotos, public.banners,
             public.pedidos, public.tentativas_login to service_role;

drop policy if exists "Catalogo publico produtos" on public.produtos;
drop policy if exists "Catalogo publico cores"    on public.produto_cores;
drop policy if exists "Catalogo publico fotos"    on public.produto_fotos;
drop policy if exists "Banners publicos SELECT"   on public.banners;

create policy "Catalogo publico produtos" on public.produtos      for select to anon, authenticated using (ativo);
create policy "Catalogo publico cores"    on public.produto_cores for select to anon, authenticated
  using (exists (select 1 from public.produtos p where p.id = produto_id and p.ativo));
create policy "Catalogo publico fotos"    on public.produto_fotos for select to anon, authenticated using (true);
create policy "Banners publicos SELECT"   on public.banners       for select to anon, authenticated using (ativo);

-- ---------- Storage ----------
-- produtos e banners: públicos para leitura (servidos direto pela CDN do Supabase).
-- marcas-clientes: privado; visitante só pode ENVIAR imagem pequena (até 3 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('produtos',        'produtos',        true,  8388608, array['image/jpeg','image/png','image/webp']),
  ('banners',         'banners',         true,  8388608, array['image/jpeg','image/png','image/webp']),
  ('marcas-clientes', 'marcas-clientes', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Envio publico de marca do cliente" on storage.objects;
create policy "Envio publico de marca do cliente"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'marcas-clientes' and (storage.foldername(name))[1] is null);
-- Sem políticas de SELECT/UPDATE/DELETE: ninguém de fora lista, baixa, troca ou apaga arquivos.
-- Upload de fotos e banners é feito pelo painel com URLs assinadas geradas no servidor.
