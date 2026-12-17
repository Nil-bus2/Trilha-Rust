-- =====================================================================
-- Trilha Rust — banco de dados no Supabase
--
-- Como usar: Supabase › SQL Editor › New query › cole este arquivo inteiro › Run.
-- Pode rodar mais de uma vez: tudo usa "if not exists" / "or replace".
--
-- Três tabelas, todas protegidas por Row Level Security (RLS):
--   perfis     → nome e foto de cada aluno (criado sozinho no cadastro)
--   progresso  → o estado completo do aluno (XP, lições, projetos...), 1 linha por aluno
--   historico  → cada atividade (lição lida, quiz, passo, conquista...), só cresce
--
-- A chave publicável (sb_publishable_...) fica no código do site, à vista de todos.
-- Quem protege os dados são as políticas abaixo: cada aluno só enxerga e grava
-- as PRÓPRIAS linhas, comparando user_id com auth.uid() (o id do token de login).
-- =====================================================================

-- ---------------------------------------------------------------- perfis
create table if not exists public.perfis (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null default '' check (char_length(nome) <= 80),
  avatar_url  text,
  criado_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------- progresso
create table if not exists public.progresso (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  dados          jsonb not null default '{}'::jsonb
                 check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) < 500000),
  xp             integer not null default 0,      -- copiado de dados->'xp' (útil para ranking futuro)
  atualizado_em  timestamptz not null default now()
);

-- ---------------------------------------------------------------- historico
create table if not exists public.historico (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo        text not null check (tipo in (
                'licao_lida', 'quiz', 'licao_concluida', 'passo',
                'projeto_concluido', 'conquista', 'revisao', 'relampago')),
  referencia  text not null default '' check (char_length(referencia) <= 60),
  xp          integer not null default 0 check (xp between 0 and 2000),
  detalhes    jsonb not null default '{}'::jsonb check (pg_column_size(detalhes) < 4000),
  criado_em   timestamptz not null default now()
);

create index if not exists historico_por_aluno on public.historico (user_id, criado_em desc);

-- ---------------------------------------------------------------- RLS
alter table public.perfis    enable row level security;
alter table public.progresso enable row level security;
alter table public.historico enable row level security;

-- "(select auth.uid())" em vez de "auth.uid()": o Postgres calcula uma vez por
-- consulta, e não uma vez por linha (recomendação de desempenho do Supabase).
drop policy if exists "perfil: ler o próprio"      on public.perfis;
drop policy if exists "perfil: editar o próprio"   on public.perfis;
create policy "perfil: ler o próprio"    on public.perfis for select to authenticated using ((select auth.uid()) = id);
create policy "perfil: editar o próprio" on public.perfis for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "progresso: ler o próprio"     on public.progresso;
drop policy if exists "progresso: criar o próprio"   on public.progresso;
drop policy if exists "progresso: alterar o próprio" on public.progresso;
create policy "progresso: ler o próprio"     on public.progresso for select to authenticated using ((select auth.uid()) = user_id);
create policy "progresso: criar o próprio"   on public.progresso for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "progresso: alterar o próprio" on public.progresso for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- O histórico só cresce: há política de leitura e de inserção, e NENHUMA de
-- update/delete. Sem política, o RLS nega; ninguém reescreve o passado.
drop policy if exists "historico: ler o próprio"    on public.historico;
drop policy if exists "historico: inserir o próprio" on public.historico;
create policy "historico: ler o próprio"     on public.historico for select to authenticated using ((select auth.uid()) = user_id);
create policy "historico: inserir o próprio" on public.historico for insert to authenticated with check ((select auth.uid()) = user_id);

-- Permissões de tabela (o RLS filtra as linhas; o GRANT libera a operação).
-- Visitantes (papel anon) não acessam nada.
revoke all on public.perfis, public.progresso, public.historico from anon, authenticated;
grant select, update                 on public.perfis    to authenticated;
grant select, insert, update         on public.progresso to authenticated;
grant select, insert                 on public.historico to authenticated;

-- ---------------------------------------------------------------- gatilhos
-- Mantém progresso.xp e progresso.atualizado_em em dia a cada gravação.
create or replace function public.progresso_antes_de_gravar()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.xp := coalesce((new.dados ->> 'xp')::integer, 0);
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists progresso_antes_de_gravar on public.progresso;
create trigger progresso_antes_de_gravar
  before insert or update on public.progresso
  for each row execute function public.progresso_antes_de_gravar();

-- Cria o perfil assim que alguém se cadastra (e-mail ou GitHub).
-- "security definer": roda com as permissões do dono da função, pois o
-- cadastro acontece antes de existir um usuário logado para passar no RLS.
create or replace function public.criar_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome, avatar_url)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'nome', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),   -- GitHub: nome completo
      nullif(new.raw_user_meta_data ->> 'user_name', ''),   -- GitHub: login
      split_part(new.email, '@', 1)
    ), 80),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ---------------------------------------------------------------- excluir conta (LGPD)
-- O próprio aluno apaga a conta. O "on delete cascade" leva junto o perfil,
-- o progresso e todo o histórico.
create or replace function public.excluir_minha_conta()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.excluir_minha_conta() from public, anon;
grant  execute on function public.excluir_minha_conta() to authenticated;
