-- Close the pairing loophole and tidy RLS.
--
-- Before this migration any signed-in account (anyone can sign up by email)
-- could:
--   * list every pending invite code and its couple_id
--     (policy couple_invites_active_lookup had no code filter),
--   * join a couple straight from its couple_id, without a code
--     (couple_members_insert only checked user_id),
--   * create an invite for a couple it doesn't belong to,
--   * mark anyone's pending invite as accepted.
--
-- Now joining goes through one function that checks the code and does the
-- whole join in one transaction, and the direct table rules only allow what
-- the app itself needs.

-- 1. Join by code, atomically.
create or replace function public.join_couple(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.couple_invites%rowtype;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  if exists (select 1 from public.couple_members where user_id = v_uid) then
    raise exception 'Already in a couple' using errcode = 'P0001';
  end if;

  select * into v_invite
  from public.couple_invites
  where code = upper(btrim(p_code))
    and accepted_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Code not found or expired' using errcode = 'P0002';
  end if;

  -- The couple_members_max_two trigger still caps the couple at 2.
  insert into public.couple_members (couple_id, user_id)
  values (v_invite.couple_id, v_uid);

  update public.couple_invites
  set accepted_at = now()
  where id = v_invite.id;

  return v_invite.couple_id;
end;
$$;

revoke execute on function public.join_couple(text) from public, anon;
grant execute on function public.join_couple(text) to authenticated;

-- Helper for the insert rule below: may this user found this couple?
-- True only for a brand-new couple that has no members yet.
create or replace function public.can_found_couple(p_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.couples c
    where c.id = p_couple_id
      and c.created_at > now() - interval '1 hour'
      and not exists (select 1 from public.couple_members m where m.couple_id = c.id)
  );
$$;

revoke execute on function public.can_found_couple(uuid) from public, anon;
grant execute on function public.can_found_couple(uuid) to authenticated;

-- 2. Direct membership inserts only for founding a new, empty couple.
drop policy if exists "couple_members_insert" on public.couple_members;
create policy "couple_members_insert" on public.couple_members
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_found_couple(couple_id)
  );

drop policy if exists "couple_members_delete" on public.couple_members;
create policy "couple_members_delete" on public.couple_members
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 3. Invites: no more open listing; only members create or change them.
drop policy if exists "couple_invites_active_lookup" on public.couple_invites;

drop policy if exists "couple_invites_read" on public.couple_invites;
create policy "couple_invites_read" on public.couple_invites
  for select to authenticated
  using (public.is_couple_member(couple_id) or inviter_id = (select auth.uid()));

drop policy if exists "couple_invites_insert" on public.couple_invites;
create policy "couple_invites_insert" on public.couple_invites
  for insert to authenticated
  with check (
    inviter_id = (select auth.uid())
    and public.is_couple_member(couple_id)
  );

drop policy if exists "couple_invites_update" on public.couple_invites;
create policy "couple_invites_update" on public.couple_invites
  for update to authenticated
  using (public.is_couple_member(couple_id))
  with check (public.is_couple_member(couple_id));

-- 4. Same rules, evaluated once per query instead of once per row.
drop policy if exists "users_own" on public.users;
create policy "users_own" on public.users
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "users_partner_read" on public.users;
create policy "users_partner_read" on public.users
  for select to authenticated
  using (exists (
    select 1
    from public.couple_members cm1
    join public.couple_members cm2 on cm1.couple_id = cm2.couple_id
    where cm1.user_id = (select auth.uid()) and cm2.user_id = users.id
  ));

drop policy if exists "own reminders read" on public.goal_reminders;
drop policy if exists "own reminders insert" on public.goal_reminders;
drop policy if exists "own reminders update" on public.goal_reminders;
drop policy if exists "own reminders delete" on public.goal_reminders;
create policy "own reminders" on public.goal_reminders
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 5. Photos bucket: images only, 10 MB cap (the app uploads ~1200px JPEGs).
update storage.buckets
set file_size_limit = 10 * 1024 * 1024,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
where id = 'media';

-- 6. Indexes for lookups the app and its rules do.
create index if not exists couple_invites_couple_id_idx on public.couple_invites (couple_id);
create index if not exists goal_reminders_user_id_idx on public.goal_reminders (user_id);
