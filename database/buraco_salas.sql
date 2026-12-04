create table if not exists public.buraco_salas (
 codigo text primary key check (codigo ~ '^[A-Z0-9]{4}$'),
 token_hash text not null,
 placar jsonb not null,
 atualizado_em timestamptz not null default now()
);
alter table public.buraco_salas enable row level security;
revoke all on public.buraco_salas from anon, authenticated, public;
grant select, insert, update on public.buraco_salas to service_role;
