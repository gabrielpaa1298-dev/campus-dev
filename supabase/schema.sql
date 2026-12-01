-- Campus Dev — rode no SQL Editor do Supabase (uma vez).
-- Guarda o progresso de cada aluno; cada pessoa só lê e grava o próprio registro.

create table if not exists public.campus_state (
  user_id uuid primary key references auth.users on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.campus_state enable row level security;

drop policy if exists "dono lê" on public.campus_state;
drop policy if exists "dono grava" on public.campus_state;
drop policy if exists "dono atualiza" on public.campus_state;

create policy "dono lê" on public.campus_state for select using (auth.uid() = user_id);
create policy "dono grava" on public.campus_state for insert with check (auth.uid() = user_id);
create policy "dono atualiza" on public.campus_state for update using (auth.uid() = user_id);
