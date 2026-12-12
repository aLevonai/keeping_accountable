-- Reactions on check-ins: one emoji per person per check-in, visible only
-- to the couple that owns the check-in.

create table if not exists public.completion_reactions (
  completion_id uuid not null references public.completions(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  emoji text not null check (emoji in ('❤️', '🔥', '👏', '😂', '🥹')),
  created_at timestamptz not null default now(),
  primary key (completion_id, user_id)
);

create index if not exists completion_reactions_user_id_idx on public.completion_reactions (user_id);

alter table public.completion_reactions enable row level security;

-- Is this check-in one of the caller's couple's?
create or replace function public.is_own_couple_completion(p_completion_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.completions c
    join public.goals g on g.id = c.goal_id
    join public.couple_members m on m.couple_id = g.couple_id
    where c.id = p_completion_id and m.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_own_couple_completion(uuid) from public, anon;
grant execute on function public.is_own_couple_completion(uuid) to authenticated;

create policy "reactions_read" on public.completion_reactions
  for select to authenticated
  using (public.is_own_couple_completion(completion_id));

create policy "reactions_insert" on public.completion_reactions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_own_couple_completion(completion_id));

create policy "reactions_update" on public.completion_reactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_own_couple_completion(completion_id));

create policy "reactions_delete" on public.completion_reactions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Live updates when your partner reacts.
alter publication supabase_realtime add table public.completion_reactions;
