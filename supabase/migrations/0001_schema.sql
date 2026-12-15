-- Faro · Motor de cotações — schema, segurança (RLS) e proposta pública.
-- Rode uma vez no SQL Editor do Supabase (ou `supabase db push`).

create extension if not exists pgcrypto;

-- ---------- Usuários ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text not null default '',
  papel text not null default 'vendedor' check (papel in ('admin','vendedor')),
  base_id text,
  whatsapp text,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

-- O papel vem do app_metadata (só a chave de serviço consegue definir), nunca do cadastro do usuário.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome, email, papel, base_id, whatsapp)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    new.email,
    case when new.raw_app_meta_data->>'papel' = 'admin' then 'admin' else 'vendedor' end,
    new.raw_app_meta_data->>'base_id',
    new.raw_user_meta_data->>'whatsapp'
  ) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and papel = 'admin' and ativo)
$$;

-- ---------- Configuração (mesmo formato do dados.json) ----------
create table if not exists public.regionais (id text primary key, nome text not null, ufs text[] not null default '{}');
create table if not exists public.bases (id text primary key, nome text not null, publico text, regionais text[] not null default '{}');
create table if not exists public.categorias (id text primary key, nome text not null, tipo_veiculo text not null, desempate int not null default 9);
create table if not exists public.servicos (id text primary key, nome text not null, tipo text not null default 'beneficio', descricao text);
create table if not exists public.adicionais (id text primary key, nome text not null, preco_centavos int not null default 0 check (preco_centavos >= 0), conflita_com text[] not null default '{}');
create table if not exists public.planos (
  id text primary key, nome text not null, descricao text not null default '', tipo_veiculo text not null,
  ordem int not null default 10, regionais text[] not null default '{}', composicao jsonb not null default '{}'
);
create table if not exists public.tabelas (
  id text primary key, regional text not null references public.regionais(id), nome text not null,
  vigente_de date not null, vigente_ate date, adesao_padrao_centavos int not null check (adesao_padrao_centavos >= 0),
  lista_de_veiculos text not null, faixas jsonb not null default '[]',
  check (vigente_ate is null or vigente_ate >= vigente_de)
);
create table if not exists public.listas_veiculos (id text primary key, conteudo jsonb not null);

-- ---------- Negociação e cotação ----------
create table if not exists public.negociacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  etapa text not null default 'novo_lead' check (etapa in ('novo_lead','cotacao','em_negociacao','venda','perdida')),
  cliente_nome text not null, cliente_celular text not null, cliente_email text,
  placa text, tipo text not null check (tipo in ('carro','moto','caminhao')),
  marca text not null, modelo text not null, ano_modelo int, valor_fipe_centavos bigint not null check (valor_fipe_centavos >= 0),
  uf text, base_id text not null,
  vendedor_id uuid not null references public.profiles(id) default auth.uid(),
  motivo_perda text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.cotacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  negociacao_id uuid not null references public.negociacoes(id) on delete cascade,
  vendedor_id uuid not null references public.profiles(id) default auth.uid(),
  token uuid not null unique default gen_random_uuid(),
  status text not null check (status in ('ok','fora_da_tabela')),
  plano_escolhido text,
  valida_ate date,
  retrato jsonb not null,           -- R26: tudo o que foi cotado, como texto e números
  created_at timestamptz not null default now()
);
-- Linha do tempo da negociação (criada, cotada, proposta enviada, mudou de etapa).
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  negociacao_id uuid not null references public.negociacoes(id) on delete cascade,
  vendedor_id uuid not null references public.profiles(id) default auth.uid(),
  tipo text not null check (tipo in ('criada','cotacao','proposta_enviada','etapa','editada')),
  detalhe text,
  created_at timestamptz not null default now()
);
create index if not exists eventos_neg_idx on public.eventos(negociacao_id);
create index if not exists cotacoes_neg_idx on public.cotacoes(negociacao_id);
create index if not exists neg_vend_idx on public.negociacoes(vendedor_id);

-- R26: cotação gerada nunca muda.
create or replace function public.cotacao_imutavel() returns trigger language plpgsql as $$
begin raise exception 'Cotação gerada não pode ser alterada'; end $$;
drop trigger if exists cotacoes_imutavel on public.cotacoes;
create trigger cotacoes_imutavel before update on public.cotacoes for each row execute function public.cotacao_imutavel();

-- ---------- RLS ----------
do $$ declare t text; begin
  foreach t in array array['regionais','bases','categorias','servicos','adicionais','planos','tabelas','listas_veiculos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists ler on public.%I', t);
    execute format('drop policy if exists admin_escreve on public.%I', t);
    execute format('create policy ler on public.%I for select to authenticated using (true)', t);
    execute format('create policy admin_escreve on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
drop policy if exists ler on public.profiles;
drop policy if exists admin_escreve on public.profiles;
create policy ler on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy admin_escreve on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.negociacoes enable row level security;
drop policy if exists dono on public.negociacoes;
drop policy if exists cria on public.negociacoes;
drop policy if exists altera on public.negociacoes;
create policy dono on public.negociacoes for select to authenticated using (vendedor_id = auth.uid() or public.is_admin());
create policy cria on public.negociacoes for insert to authenticated with check (vendedor_id = auth.uid());
create policy altera on public.negociacoes for update to authenticated
  using (vendedor_id = auth.uid() or public.is_admin()) with check (vendedor_id = auth.uid() or public.is_admin());

alter table public.cotacoes enable row level security;
drop policy if exists dono on public.cotacoes;
drop policy if exists cria on public.cotacoes;
create policy dono on public.cotacoes for select to authenticated using (vendedor_id = auth.uid() or public.is_admin());
create policy cria on public.cotacoes for insert to authenticated with check (
  vendedor_id = auth.uid()
  and exists (select 1 from public.negociacoes n where n.id = negociacao_id and (n.vendedor_id = auth.uid() or public.is_admin()))
);

alter table public.eventos enable row level security;
drop policy if exists dono on public.eventos;
drop policy if exists cria on public.eventos;
create policy dono on public.eventos for select to authenticated using (vendedor_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.negociacoes n where n.id = negociacao_id and n.vendedor_id = auth.uid()));
create policy cria on public.eventos for insert to authenticated with check (
  vendedor_id = auth.uid()
  and exists (select 1 from public.negociacoes n where n.id = negociacao_id and (n.vendedor_id = auth.uid() or public.is_admin()))
);

-- ---------- Proposta pública (sem login) ----------
-- Só devolve o retrato de UMA cotação, pelo token aleatório do link. Nada mais fica exposto ao público.
create or replace function public.proposta_publica(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'numero', c.numero, 'status', c.status, 'criada_em', c.created_at, 'valida_ate', c.valida_ate,
    'plano_escolhido', c.plano_escolhido, 'retrato', c.retrato
  ) from public.cotacoes c where c.token = p_token
$$;
revoke all on function public.proposta_publica(uuid) from public;
grant execute on function public.proposta_publica(uuid) to anon, authenticated;

-- ---------- Permissões de API (o RLS acima decide as linhas) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
grant usage, select on all sequences in schema public to authenticated;
