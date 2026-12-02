-- ============================================================================
-- CasaSync — Migration 001: Tabelas, Realtime e Row Level Security (RLS)
-- Execute TODO este arquivo de uma vez no SQL Editor do Supabase
-- (certifique-se de que nenhum trecho parcial esteja selecionado antes de clicar em Run).
-- ============================================================================

-- 1. Tabela de Listas Compartilhadas
create table if not exists public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nossa Casa',
  share_code text not null unique,
  custom_categories text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.shopping_lists
  add column if not exists custom_categories text[] not null default '{}';

create index if not exists idx_shopping_lists_share_code
  on public.shopping_lists (share_code);

-- 2. Tabela de Itens de Compra
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.shopping_lists(id) on delete cascade,
  title text not null,
  category text not null,
  tier text not null check (tier in ('basico', 'luxo')),
  is_purchased boolean not null default false,
  added_by text not null default 'Eu',
  status text not null default 'pendente' check (status in ('pendente', 'pesquisando', 'comprado')),
  assigned_to text,
  quantity integer not null default 1 check (quantity >= 1),
  estimated_price numeric(12, 2),
  actual_price numeric(12, 2),
  notes text,
  link text,
  created_at timestamptz not null default now()
);

alter table public.shopping_items
  add column if not exists status text not null default 'pendente',
  add column if not exists assigned_to text,
  add column if not exists quantity integer not null default 1,
  add column if not exists estimated_price numeric(12, 2),
  add column if not exists actual_price numeric(12, 2),
  add column if not exists notes text,
  add column if not exists link text;

create index if not exists idx_shopping_items_list_id
  on public.shopping_items (list_id, created_at desc);

-- Mantém is_purchased e status sempre consistentes mesmo quando apenas um deles for atualizado
create or replace function public.sync_shopping_item_status()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'comprado' then
      new.is_purchased := true;
    elsif new.is_purchased = true then
      new.status := 'comprado';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    new.is_purchased := (new.status = 'comprado');
  elsif new.is_purchased is distinct from old.is_purchased then
    if new.is_purchased = true then
      new.status := 'comprado';
    elsif old.status = 'comprado' then
      new.status := 'pendente';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_shopping_item_status on public.shopping_items;
create trigger trg_sync_shopping_item_status
  before insert or update on public.shopping_items
  for each row
  execute function public.sync_shopping_item_status();

-- 3. Tabela de Membros da Lista (para autenticação anônima/mágica + Realtime seguro com RLS)
create table if not exists public.list_members (
  list_id uuid not null references public.shopping_lists(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  display_name text not null default 'Eu',
  role text not null default 'partner' check (role in ('owner', 'partner')),
  joined_at timestamptz not null default now(),
  primary key (list_id, user_id)
);

create index if not exists idx_list_members_user_id
  on public.list_members (user_id);

-- 4. Funções RPC seguras para criar ou entrar em uma lista via share_code
-- Nota: usa SECURITY DEFINER para validar o share_code exato sem expor todas as listas via SELECT aberto.

create or replace function public.create_shopping_list(
  p_name text default 'Nossa Casa',
  p_share_code text default null,
  p_display_name text default 'Eu'
)
returns public.shopping_lists
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_list public.shopping_lists;
begin
  if v_uid is null then
    raise exception 'Sessão Supabase Auth necessária (ative Anonymous Sign-Ins ou Magic Link).';
  end if;

  v_code := upper(trim(coalesce(p_share_code, '')));
  if v_code = '' then
    v_code := 'CASA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
  end if;

  insert into public.shopping_lists (name, share_code)
  values (coalesce(nullif(trim(p_name), ''), 'Nossa Casa'), v_code)
  on conflict (share_code) do update set name = excluded.name
  returning * into v_list;

  insert into public.list_members (list_id, user_id, display_name, role)
  values (v_list.id, v_uid, coalesce(nullif(trim(p_display_name), ''), 'Eu'), 'owner')
  on conflict (list_id, user_id) do nothing;

  return v_list;
end;
$$;

create or replace function public.join_list_by_share_code(
  p_share_code text,
  p_display_name text default 'Parceiro(a)'
)
returns public.shopping_lists
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_share_code, '')));
  v_list public.shopping_lists;
begin
  if v_uid is null then
    raise exception 'Sessão Supabase Auth necessária (ative Anonymous Sign-Ins ou Magic Link).';
  end if;

  select * into v_list
  from public.shopping_lists
  where share_code = v_code
  limit 1;

  if not found then
    -- Se a lista com esse código ainda não existir, cria automaticamente para fluxo zero-fricção
    insert into public.shopping_lists (name, share_code)
    values ('Nossa Casa', v_code)
    returning * into v_list;
  end if;

  insert into public.list_members (list_id, user_id, display_name, role)
  values (v_list.id, v_uid, coalesce(nullif(trim(p_display_name), ''), 'Parceiro(a)'), 'partner')
  on conflict (list_id, user_id) do update
    set display_name = excluded.display_name;

  return v_list;
end;
$$;

grant usage on schema public to anon, authenticated, service_role;
grant all on public.shopping_lists to authenticated, anon, service_role;
grant all on public.shopping_items to authenticated, anon, service_role;
grant all on public.list_members to authenticated, service_role;

grant execute on function public.create_shopping_list(text, text, text) to authenticated;
grant execute on function public.join_list_by_share_code(text, text) to authenticated;

-- 5. Habilita Row Level Security (RLS)
alter table public.shopping_lists enable row level security;
alter table public.shopping_items enable row level security;
alter table public.list_members enable row level security;

-- Helper para verificar se o usuário pertence à lista ou enviou o header x-share-code correspondente
create or replace function public.user_has_list_access(p_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.list_members m
    where m.list_id = p_list_id
      and m.user_id = auth.uid()
  )
  or exists (
    select 1
    from public.shopping_lists l
    where l.id = p_list_id
      and l.share_code = upper(coalesce((nullif(current_setting('request.headers', true), '')::json ->> 'x-share-code'), ''))
  );
$$;

grant execute on function public.user_has_list_access(uuid) to authenticated, anon;

-- Políticas de shopping_lists
drop policy if exists "Membros ou portadores do share_code visualizam a lista" on public.shopping_lists;
create policy "Membros ou portadores do share_code visualizam a lista"
  on public.shopping_lists
  for select
  to authenticated, anon
  using (public.user_has_list_access(id));

drop policy if exists "Membros atualizam dados da lista" on public.shopping_lists;
create policy "Membros atualizam dados da lista"
  on public.shopping_lists
  for update
  to authenticated, anon
  using (public.user_has_list_access(id))
  with check (public.user_has_list_access(id));

-- Políticas de shopping_items (SELECT, INSERT, UPDATE, DELETE colaborativos)
drop policy if exists "Casal visualiza itens da sua lista" on public.shopping_items;
create policy "Casal visualiza itens da sua lista"
  on public.shopping_items
  for select
  to authenticated, anon
  using (public.user_has_list_access(list_id));

drop policy if exists "Casal adiciona itens na sua lista" on public.shopping_items;
create policy "Casal adiciona itens na sua lista"
  on public.shopping_items
  for insert
  to authenticated, anon
  with check (public.user_has_list_access(list_id));

drop policy if exists "Casal atualiza itens da sua lista" on public.shopping_items;
create policy "Casal atualiza itens da sua lista"
  on public.shopping_items
  for update
  to authenticated, anon
  using (public.user_has_list_access(list_id))
  with check (public.user_has_list_access(list_id));

drop policy if exists "Casal remove itens da sua lista" on public.shopping_items;
create policy "Casal remove itens da sua lista"
  on public.shopping_items
  for delete
  to authenticated, anon
  using (public.user_has_list_access(list_id));

-- Políticas de list_members
drop policy if exists "Membros visualizam quem participa da lista" on public.list_members;
create policy "Membros visualizam quem participa da lista"
  on public.list_members
  for select
  to authenticated
  using (public.user_has_list_access(list_id));

drop policy if exists "Usuário gerencia sua própria associação" on public.list_members;
create policy "Usuário gerencia sua própria associação"
  on public.list_members
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 6. Habilita Supabase Realtime na tabela shopping_items (e shopping_lists)
alter table public.shopping_items replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shopping_items'
  ) then
    alter publication supabase_realtime add table public.shopping_items;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shopping_lists'
  ) then
    alter publication supabase_realtime add table public.shopping_lists;
  end if;
end;
$$;
