create table public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.hospital_members (
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'staff')),
  created_at timestamptz not null default now(),
  primary key (hospital_id, user_id)
);

create index hospital_members_user_id_idx on public.hospital_members(user_id);

create table public.hms_documents (
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  collection text not null check (collection in ('patients', 'doctors', 'appointments', 'beds', 'invoices', 'settings')),
  payload jsonb not null,
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now(),
  primary key (hospital_id, collection),
  check (
    (collection = 'settings' and jsonb_typeof(payload) = 'object')
    or (collection <> 'settings' and jsonb_typeof(payload) = 'array')
  )
);

create or replace function public.is_hospital_member(target_hospital_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.hospital_members
    where hospital_id = target_hospital_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function public.can_manage_hospital(target_hospital_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.hospital_members
    where hospital_id = target_hospital_id
      and user_id = (select auth.uid())
      and role in ('owner', 'admin')
  );
$$;

create or replace function public.provision_hospital_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hospital_name text;
  new_hospital_id uuid;
begin
  hospital_name := nullif(btrim(new.raw_user_meta_data ->> 'hospital_name'), '');
  if hospital_name is null or char_length(hospital_name) > 120 then
    raise exception 'A valid hospital name is required to create an account.';
  end if;

  insert into public.hospitals (name)
  values (hospital_name)
  returning id into new_hospital_id;

  insert into public.hospital_members (hospital_id, user_id, role)
  values (new_hospital_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created_provision_hospital
  after insert on auth.users
  for each row execute function public.provision_hospital_for_new_user();

alter table public.hospitals enable row level security;
alter table public.hospital_members enable row level security;
alter table public.hms_documents enable row level security;

create policy "Members can read their hospitals"
  on public.hospitals for select to authenticated
  using (public.is_hospital_member(id));

create policy "Users can read their memberships"
  on public.hospital_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Members can read hospital documents"
  on public.hms_documents for select to authenticated
  using (public.is_hospital_member(hospital_id));

revoke all on public.hospitals, public.hospital_members, public.hms_documents from anon, authenticated;
grant select on public.hospitals, public.hospital_members, public.hms_documents to authenticated;

create or replace function public.save_hms_document(
  target_hospital_id uuid,
  target_collection text,
  new_payload jsonb,
  expected_revision integer
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_revision integer;
begin
  if not public.can_manage_hospital(target_hospital_id) then
    raise exception 'You do not have permission to change this hospital workspace.'
      using errcode = '42501';
  end if;
  if expected_revision is null or expected_revision < 0 then
    raise exception 'A valid document revision is required.' using errcode = '22023';
  end if;
  if target_collection is null or target_collection not in ('patients', 'doctors', 'appointments', 'beds', 'invoices', 'settings') then
    raise exception 'Unknown HMS data collection.' using errcode = '22023';
  end if;
  if (target_collection = 'settings' and jsonb_typeof(new_payload) is distinct from 'object')
     or (target_collection <> 'settings' and jsonb_typeof(new_payload) is distinct from 'array') then
    raise exception 'The supplied HMS data has an invalid format.' using errcode = '22023';
  end if;

  insert into public.hms_documents (hospital_id, collection, payload, revision)
  values (
    target_hospital_id,
    target_collection,
    case when target_collection = 'settings' then '{}'::jsonb else '[]'::jsonb end,
    0
  )
  on conflict (hospital_id, collection) do nothing;

  select revision into current_revision
  from public.hms_documents
  where hospital_id = target_hospital_id and collection = target_collection
  for update;

  if current_revision <> expected_revision then
    raise exception 'This data changed in another session. Reload the page before saving again.'
      using errcode = '40001';
  end if;

  update public.hms_documents
  set payload = new_payload,
      revision = current_revision + 1,
      updated_at = now()
  where hospital_id = target_hospital_id and collection = target_collection;

  return current_revision + 1;
end;
$$;

create or replace function public.clear_hms_documents(target_hospital_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.can_manage_hospital(target_hospital_id) then
    raise exception 'You do not have permission to clear this hospital workspace.'
      using errcode = '42501';
  end if;

  delete from public.hms_documents where hospital_id = target_hospital_id;
end;
$$;

revoke all on function public.is_hospital_member(uuid) from public, anon;
revoke all on function public.can_manage_hospital(uuid) from public, anon;
revoke all on function public.save_hms_document(uuid, text, jsonb, integer) from public, anon;
revoke all on function public.clear_hms_documents(uuid) from public, anon;
grant execute on function public.is_hospital_member(uuid) to authenticated;
grant execute on function public.can_manage_hospital(uuid) to authenticated;
grant execute on function public.save_hms_document(uuid, text, jsonb, integer) to authenticated;
grant execute on function public.clear_hms_documents(uuid) to authenticated;
