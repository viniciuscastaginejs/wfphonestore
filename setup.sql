-- =====================================================================
--  WF PHONE STORE — banco do catálogo (iPhone, Xiaomi e acessórios)
--  Cole tudo no Supabase > SQL Editor > Run (uma vez só).
--  Antes de rodar, confira os e-mails de dono na seção 4 (em minúsculas).
--  Os funcionários o dono cadastra pelo painel.
-- =====================================================================

-- 1) APARELHOS ---------------------------------------------------------
create table if not exists public.produtos (
  id             uuid primary key default gen_random_uuid(),
  categoria      text not null default 'celular' -- celular | acessorio
                 check (categoria in ('celular','acessorio')),
  tipo           text,                          -- acessório: Fone, Carregador, Capinha…
  compativel     text,                          -- acessório: ex. iPhone 15 / USB-C
  marca          text not null default 'Apple',  -- Apple, Xiaomi, JBL…
  modelo         text not null,                 -- ex: iPhone 16 Pro Max / Carregador 20W
  armazenamento  text,                          -- ex: 256GB
  cor            text,                          -- ex: Titânio Natural
  condicao       text not null default 'Seminovo'
                 check (condicao in ('Novo','Seminovo','Mostruário')),
  bateria        int  check (bateria between 0 and 100),
  preco          numeric(10,2),                 -- vazio = "Consulte"
  preco_antigo   numeric(10,2),                 -- preço "de" riscado (opcional)
  parcelas       int  default 12,               -- "em até 12x no cartão"
  garantia       text,                          -- ex: 6 meses de garantia da loja
  descricao      text,
  fotos          text[] not null default '{}',  -- 1ª foto = capa
  status         text not null default 'disponivel'
                 check (status in ('disponivel','reservado','vendido')),
  quantidade     int  not null default 1,
  destaque       boolean not null default false,
  ordem          int  not null default 0,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

alter table public.produtos add column if not exists marca text not null default 'Apple';
-- versões antigas: Vitrine virou Mostruário + acessórios
alter table public.produtos drop constraint if exists produtos_condicao_check;
update public.produtos set condicao = 'Mostruário' where condicao = 'Vitrine';
alter table public.produtos add constraint produtos_condicao_check check (condicao in ('Novo','Seminovo','Mostruário'));
alter table public.produtos add column if not exists categoria text not null default 'celular';
alter table public.produtos drop constraint if exists produtos_categoria_check;
alter table public.produtos add constraint produtos_categoria_check check (categoria in ('celular','acessorio'));
alter table public.produtos add column if not exists tipo text;
alter table public.produtos add column if not exists compativel text;
create index if not exists produtos_categoria_idx on public.produtos (categoria, status);

create or replace function public.tg_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;

drop trigger if exists produtos_atualizado on public.produtos;
create trigger produtos_atualizado before update on public.produtos
for each row execute function public.tg_atualizado_em();

-- 2) CONFIGURAÇÕES DA LOJA (uma linha só) ------------------------------
create table if not exists public.config (
  id         int primary key default 1 check (id = 1),
  whatsapp   text default '5516993993254',
  instagram  text default 'wfphonestore',
  endereco   text default 'Sertãozinho - SP',
  aviso      text default 'Aparelhos revisados, com garantia e procedência.'
);
insert into public.config (id) values (1) on conflict (id) do nothing;
update public.config set whatsapp = '5516993993254' where id = 1 and coalesce(whatsapp, '') = '';

-- 3) EQUIPE: QUEM ENTRA NO /admin -----------------------------------
--  dono .......... mexe em tudo (estoque, equipe e dados da loja)
--  funcionario ... cria, edita e exclui aparelhos
create table if not exists public.equipe (
  email      text primary key check (email = lower(email)),
  nome       text not null default '',
  papel      text not null default 'funcionario' check (papel in ('dono','funcionario')),
  criado_em  timestamptz not null default now(),
  criado_por text
);

create or replace function public.meu_email() returns text
language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe e where e.email = public.meu_email());
$$;

create or replace function public.is_dono() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe e where e.email = public.meu_email() and e.papel = 'dono');
$$;

-- usado pelo painel para saber quem entrou
create or replace function public.meu_papel() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('nome', e.nome, 'papel', e.papel, 'email', e.email)
  from public.equipe e where e.email = public.meu_email();
$$;

-- só quem está logado consulta o próprio papel (is_admin fica aberto: o catálogo público usa na regra de leitura)
revoke execute on function public.is_dono() from public, anon;
revoke execute on function public.meu_papel() from public, anon;
grant execute on function public.is_dono() to authenticated;
grant execute on function public.meu_papel() to authenticated;

-- registra quem mexeu por último em cada aparelho
alter table public.produtos add column if not exists atualizado_por text;
create or replace function public.tg_quem_mexeu() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_por := nullif(public.meu_email(), ''); return new; end $$;
drop trigger if exists produtos_quem_mexeu on public.produtos;
create trigger produtos_quem_mexeu before insert or update on public.produtos
for each row execute function public.tg_quem_mexeu();

alter table public.produtos enable row level security;
alter table public.config   enable row level security;
alter table public.equipe   enable row level security;

-- catálogo: todo mundo vê o que não foi vendido; equipe vê tudo
drop policy if exists "catalogo publico" on public.produtos;
create policy "catalogo publico" on public.produtos
  for select using (status <> 'vendido' or public.is_admin());

-- dono e funcionários criam, editam e excluem aparelhos
drop policy if exists "admin gerencia produtos" on public.produtos;
drop policy if exists "equipe gerencia produtos" on public.produtos;
create policy "equipe gerencia produtos" on public.produtos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- dados da loja: todo mundo lê, só o dono altera
drop policy if exists "config publica" on public.config;
create policy "config publica" on public.config for select using (true);
drop policy if exists "admin edita config" on public.config;
drop policy if exists "dono edita config" on public.config;
create policy "dono edita config" on public.config
  for update to authenticated using (public.is_dono()) with check (public.is_dono());

-- equipe: quem é da equipe vê a lista; só o dono adiciona, altera e remove
drop policy if exists "equipe ve equipe" on public.equipe;
create policy "equipe ve equipe" on public.equipe
  for select to authenticated using (public.is_admin());
drop policy if exists "dono adiciona" on public.equipe;
create policy "dono adiciona" on public.equipe
  for insert to authenticated with check (public.is_dono());
drop policy if exists "dono altera" on public.equipe;
create policy "dono altera" on public.equipe
  for update to authenticated using (public.is_dono() and email <> public.meu_email())
  with check (public.is_dono());
drop policy if exists "dono remove" on public.equipe;
create policy "dono remove" on public.equipe
  for delete to authenticated using (public.is_dono() and email <> public.meu_email());

-- permissões das tabelas (projetos novos do Supabase não liberam sozinhos)
grant usage on schema public to anon, authenticated;
grant select on public.produtos, public.config to anon;
grant select, insert, update, delete on public.produtos to authenticated;
grant select, update on public.config to authenticated;
grant select, insert, update, delete on public.equipe to authenticated;

-- 4) DONOS (TROQUE AQUI) — os funcionários o dono cadastra pelo painel ----
insert into public.equipe (email, nome, papel) values
  ('viniciuscastagine1@gmail.com', 'Vinícius (MLX)', 'dono'),
  ('wfphonestoretecnico@gmail.com', 'WF Phone Store', 'dono')
on conflict (email) do nothing;

-- 5) FOTOS (Storage) ---------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do update set public = true;

drop policy if exists "fotos admin insere" on storage.objects;
create policy "fotos admin insere" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and public.is_admin());

drop policy if exists "fotos admin altera" on storage.objects;
create policy "fotos admin altera" on storage.objects
  for update to authenticated using (bucket_id = 'fotos' and public.is_admin());

drop policy if exists "fotos admin apaga" on storage.objects;
create policy "fotos admin apaga" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.is_admin());

-- 6) APARELHOS DE EXEMPLO (pode apagar depois pelo /admin) -------------
insert into public.produtos (marca, modelo, armazenamento, cor, condicao, bateria, preco, parcelas, garantia, descricao, fotos, destaque, ordem)
select * from (values
  ('Apple', 'iPhone 16', '128GB', 'Preto',  'Seminovo', 100, null::numeric, 12, '6 meses de garantia da loja',
   'Aparelho na caixa, sem marcas de uso.', array['assets/img/iphone16-preto.webp'],  true, 1),
  ('Apple', 'iPhone 16', '128GB', 'Branco', 'Seminovo', 100, null::numeric, 12, '6 meses de garantia da loja',
   'Aparelho na caixa, sem marcas de uso.', array['assets/img/iphone16-branco.webp'], true, 2),
  ('Xiaomi', 'Xiaomi 15', '256GB', 'Rosa', 'Novo', null::int, null::numeric, 12, 'Garantia de fábrica',
   null, array['assets/img/xiaomi15-rosa.webp'], false, 3),
  ('Xiaomi', 'Redmi 15C', '256GB', 'Azul', 'Novo', null::int, null::numeric, 12, 'Garantia de fábrica',
   null, array['assets/img/redmi-azul.webp'], false, 4)
) v
where not exists (select 1 from public.produtos);
