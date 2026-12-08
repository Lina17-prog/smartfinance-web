-- Ejecutar en el proyecto Supabase del titular antes de activar el modo sincronizado.
create table public.finance_documents (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null check(jsonb_typeof(data)='object'),
 revision bigint not null default 1 check(revision>0)
);
alter table public.finance_documents enable row level security;
revoke all on public.finance_documents from anon, authenticated;
grant select, insert, update, delete on public.finance_documents to authenticated;
create policy "leer propios" on public.finance_documents for select to authenticated using ((select auth.uid())=user_id);
create policy "insertar propios" on public.finance_documents for insert to authenticated with check ((select auth.uid())=user_id);
create policy "actualizar propios" on public.finance_documents for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "eliminar propios" on public.finance_documents for delete to authenticated using ((select auth.uid())=user_id);
