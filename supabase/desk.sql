-- OstavDesk server: company accounts, roles, invitations, data sync and photos.
-- Lives in its own schema "desk"; it does not touch the game's tables or Supabase Auth users.
-- Safe to run more than once. Apply in Supabase → SQL Editor → paste → Run.

create schema if not exists desk;
revoke all on schema desk from public, anon, authenticated;

create table if not exists desk.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120),
  recovery_hash text,
  photo_quota_mb int not null default 150,
  created_at timestamptz not null default now()
);
create table if not exists desk.users (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references desk.companies(id) on delete cascade,
  login text not null unique check (login = lower(login) and length(login) between 3 and 120),
  name text not null check (length(name) between 2 and 120),
  role text not null check (role in ('admin', 'manager', 'office', 'crew')),
  person_id text,
  active boolean not null default true,
  pass_hash text not null,
  failed int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  last_login timestamptz
);
create index if not exists users_company on desk.users(company_id);
create table if not exists desk.sessions (
  token_hash text primary key,
  user_id uuid not null references desk.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user on desk.sessions(user_id);
create table if not exists desk.invites (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  company_id uuid not null references desk.companies(id) on delete cascade,
  kind text not null check (kind in ('invite', 'reset')),
  user_id uuid references desk.users(id) on delete cascade,
  name text, role text, person_id text,
  created_by uuid references desk.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create sequence if not exists desk.rev_seq;
create table if not exists desk.records (
  company_id uuid not null references desk.companies(id) on delete cascade,
  kind text not null check (kind in ('order', 'client', 'team', 'person', 'equipment', 'item', 'doc')),
  key text not null check (length(key) between 1 and 80),
  data jsonb,
  rev bigint not null,
  deleted boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (company_id, kind, key)
);
create index if not exists records_rev on desk.records(company_id, rev);
create table if not exists desk.photos (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references desk.companies(id) on delete cascade,
  name text not null,
  bytes bytea not null,
  size int not null,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists photos_company on desk.photos(company_id);
create table if not exists desk.log (
  id bigserial primary key,
  company_id uuid not null references desk.companies(id) on delete cascade,
  at timestamptz not null default now(),
  user_id uuid,
  text text not null
);
create index if not exists log_company on desk.log(company_id, at desc);

alter table desk.companies enable row level security;
alter table desk.users enable row level security;
alter table desk.sessions enable row level security;
alter table desk.invites enable row level security;
alter table desk.records enable row level security;
alter table desk.photos enable row level security;
alter table desk.log enable row level security;
revoke all on all tables in schema desk from public, anon, authenticated;
revoke all on all sequences in schema desk from public, anon, authenticated;

-- ---------- Internal helpers (schema desk is not exposed through the API) ----------
create or replace function desk.hash_token(p text) returns text language sql immutable set search_path = '' as
$$ select encode(extensions.digest(p, 'sha256'), 'hex') $$;

create or replace function desk.new_token(prefix text) returns text language sql volatile set search_path = '' as
$$ select prefix || encode(extensions.gen_random_bytes(24), 'hex') $$;

create or replace function desk.fail(code text, message text) returns void language plpgsql set search_path = '' as
$$ begin raise exception using errcode = 'P0001', message = code, hint = message; end $$;

create or replace function desk.auth(p_token text) returns desk.users language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users;
begin
  select usr.* into u from desk.sessions s join desk.users usr on usr.id = s.user_id
   where s.token_hash = desk.hash_token(coalesce(p_token, '')) and s.expires_at > now() and usr.active;
  if u.id is null then perform desk.fail('SESSION', 'Sesja wygasła. Zaloguj się ponownie.'); end if;
  return u;
end $$;

create or replace function desk.start_session(p_user uuid) returns text language plpgsql volatile security definer set search_path = '' as $$
declare t text := desk.new_token('dsk_');
begin
  delete from desk.sessions where user_id = p_user and expires_at < now();
  insert into desk.sessions(token_hash, user_id, expires_at) values (desk.hash_token(t), p_user, now() + interval '30 days');
  update desk.users set last_login = now(), failed = 0, locked_until = null where id = p_user;
  return t;
end $$;

create or replace function desk.user_json(u desk.users) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', u.id, 'login', u.login, 'name', u.name, 'role', u.role, 'personId', u.person_id, 'active', u.active,
    'lastLogin', u.last_login, 'createdAt', u.created_at,
    'company', (select jsonb_build_object('id', c.id, 'name', c.name) from desk.companies c where c.id = u.company_id))
$$;

create or replace function desk.check_password(p text) returns void language plpgsql set search_path = '' as $$
begin
  if p is null or length(p) < 8 then perform desk.fail('PASSWORD', 'Hasło musi mieć co najmniej 8 znaków.'); end if;
  if length(p) > 200 then perform desk.fail('PASSWORD', 'Hasło jest za długie.'); end if;
end $$;

create or replace function desk.clean_login(p text) returns text language plpgsql set search_path = '' as $$
declare l text := lower(trim(coalesce(p, '')));
begin
  if l !~ '^[a-z0-9._@+-]{3,120}$' then perform desk.fail('LOGIN', 'Login: 3–120 znaków, litery, cyfry, kropka, @, - lub _.'); end if;
  return l;
end $$;

create or replace function desk.note(p_company uuid, p_user uuid, p_text text) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  insert into desk.log(company_id, user_id, text) values (p_company, p_user, left(p_text, 300));
  delete from desk.log where company_id = p_company and id < (select min(id) from (select id from desk.log where company_id = p_company order by id desc limit 500) t);
end $$;

create or replace function desk.require(u desk.users, roles text[]) returns void language plpgsql set search_path = '' as $$
begin
  if not (u.role = any(roles)) then perform desk.fail('FORBIDDEN', 'Brak uprawnień do tej operacji.'); end if;
end $$;

-- ---------- Public API (called by the app with the publishable key) ----------
create or replace function public.desk_register(p_company text, p_name text, p_login text, p_password text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare c uuid; u desk.users; recovery text := upper(substr(encode(extensions.gen_random_bytes(10), 'hex'), 1, 16)); l text := desk.clean_login(p_login);
begin
  perform desk.check_password(p_password);
  if length(trim(coalesce(p_company, ''))) < 2 then perform desk.fail('COMPANY', 'Podaj nazwę firmy.'); end if;
  if length(trim(coalesce(p_name, ''))) < 2 then perform desk.fail('NAME', 'Podaj imię i nazwisko.'); end if;
  if exists (select 1 from desk.users where login = l) then perform desk.fail('LOGIN_TAKEN', 'Ten login jest już zajęty.'); end if;
  if (select count(*) from desk.companies where created_at > now() - interval '1 hour') >= 20 then perform desk.fail('LIMIT', 'Za dużo nowych firm. Spróbuj za godzinę.'); end if;
  insert into desk.companies(name, recovery_hash) values (trim(p_company), extensions.crypt(recovery, extensions.gen_salt('bf', 8))) returning id into c;
  insert into desk.users(company_id, login, name, role, pass_hash) values (c, l, trim(p_name), 'admin', extensions.crypt(p_password, extensions.gen_salt('bf', 10))) returning * into u;
  perform desk.note(c, u.id, 'Utworzono firmę i konto administratora');
  return jsonb_build_object('token', desk.start_session(u.id), 'user', desk.user_json(u), 'recovery', substr(recovery, 1, 4) || '-' || substr(recovery, 5, 4) || '-' || substr(recovery, 9, 4) || '-' || substr(recovery, 13, 4));
end $$;

create or replace function public.desk_login(p_login text, p_password text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users;
begin
  select * into u from desk.users where login = lower(trim(coalesce(p_login, '')));
  if u.id is null then perform extensions.crypt('x', extensions.gen_salt('bf', 10)); perform desk.fail('LOGIN', 'Nieprawidłowy login lub hasło.'); end if;
  if u.locked_until is not null and u.locked_until > now() then perform desk.fail('LOCKED', 'Za dużo prób. Spróbuj ponownie za 15 minut.'); end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_password, ''), u.pass_hash) then
    update desk.users set failed = failed + 1, locked_until = case when failed + 1 >= 5 then now() + interval '15 minutes' end where id = u.id;
    if u.failed + 1 >= 5 then perform desk.note(u.company_id, u.id, 'Konto zablokowane na 15 min po 5 błędnych hasłach'); end if;
    return jsonb_build_object('error', 'Nieprawidłowy login lub hasło.');
  end if;
  if not u.active then perform desk.fail('INACTIVE', 'Konto jest wyłączone. Skontaktuj się z administratorem.'); end if;
  perform desk.note(u.company_id, u.id, 'Logowanie: ' || u.login);
  return jsonb_build_object('token', desk.start_session(u.id), 'user', desk.user_json(u));
end $$;

create or replace function public.desk_logout(p_token text) returns void language sql volatile security definer set search_path = '' as $$
  delete from desk.sessions where token_hash = desk.hash_token(coalesce(p_token, ''));
$$;

create or replace function public.desk_me(p_token text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token);
begin return desk.user_json(u); end $$;

create or replace function public.desk_change_password(p_token text, p_old text, p_new text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token);
begin
  if u.pass_hash <> extensions.crypt(coalesce(p_old, ''), u.pass_hash) then perform desk.fail('PASSWORD', 'Obecne hasło jest nieprawidłowe.'); end if;
  perform desk.check_password(p_new);
  update desk.users set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)) where id = u.id;
  delete from desk.sessions where user_id = u.id and token_hash <> desk.hash_token(p_token);
  perform desk.note(u.company_id, u.id, 'Zmieniono hasło');
end $$;

create or replace function public.desk_users(p_token text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token);
begin
  perform desk.require(u, array['admin', 'manager']);
  return jsonb_build_object(
    'users', coalesce((select jsonb_agg(desk.user_json(x) order by x.role, x.name) from desk.users x where x.company_id = u.company_id), '[]'::jsonb),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'kind', i.kind, 'name', coalesce(i.name, (select name from desk.users where id = i.user_id)), 'role', i.role, 'expiresAt', i.expires_at, 'createdAt', i.created_at) order by i.created_at desc)
      from desk.invites i where i.company_id = u.company_id and i.used_at is null and i.expires_at > now()), '[]'::jsonb),
    'log', coalesce((select jsonb_agg(jsonb_build_object('at', l.at, 'text', l.text, 'user', (select name from desk.users where id = l.user_id)) order by l.at desc) from (select * from desk.log where company_id = u.company_id order by at desc limit 60) l), '[]'::jsonb),
    'usage', jsonb_build_object(
      'photosMb', round(coalesce((select sum(size) from desk.photos where company_id = u.company_id), 0) / 1048576.0, 2),
      'photos', (select count(*) from desk.photos where company_id = u.company_id),
      'quotaMb', (select photo_quota_mb from desk.companies where id = u.company_id),
      'records', (select count(*) from desk.records where company_id = u.company_id and not deleted),
      'dataKb', round(coalesce((select sum(pg_column_size(data)) from desk.records where company_id = u.company_id), 0) / 1024.0, 1)));
end $$;

create or replace function public.desk_invite(p_token text, p_name text, p_role text, p_person text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token); t text := desk.new_token('inv_');
begin
  perform desk.require(u, array['admin', 'manager']);
  if p_role not in ('admin', 'manager', 'office', 'crew') then perform desk.fail('ROLE', 'Nieprawidłowa rola.'); end if;
  if p_role in ('admin', 'manager') and u.role <> 'admin' then perform desk.fail('FORBIDDEN', 'Tylko administrator może zapraszać kierowników i administratorów.'); end if;
  if length(trim(coalesce(p_name, ''))) < 2 then perform desk.fail('NAME', 'Podaj imię i nazwisko.'); end if;
  if p_role = 'crew' and coalesce(p_person, '') = '' then perform desk.fail('PERSON', 'Wybierz pracownika z listy zespołu.'); end if;
  if (select count(*) from desk.invites where company_id = u.company_id and created_at > now() - interval '1 day') >= 100 then perform desk.fail('LIMIT', 'Za dużo zaproszeń dzisiaj.'); end if;
  insert into desk.invites(token_hash, company_id, kind, name, role, person_id, created_by, expires_at)
  values (desk.hash_token(t), u.company_id, 'invite', trim(p_name), p_role, nullif(p_person, ''), u.id, now() + interval '7 days');
  perform desk.note(u.company_id, u.id, 'Zaproszenie: ' || trim(p_name) || ' (' || p_role || ')');
  return jsonb_build_object('token', t, 'expiresAt', now() + interval '7 days');
end $$;

create or replace function public.desk_invite_cancel(p_token text, p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token);
begin
  perform desk.require(u, array['admin', 'manager']);
  delete from desk.invites where id = p_id and company_id = u.company_id and used_at is null;
end $$;

create or replace function public.desk_invite_info(p_invite text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i desk.invites;
begin
  select * into i from desk.invites where token_hash = desk.hash_token(coalesce(p_invite, '')) and used_at is null and expires_at > now();
  if i.id is null then perform desk.fail('INVITE', 'Link jest nieważny lub wygasł. Poproś administratora o nowy.'); end if;
  return jsonb_build_object('kind', i.kind, 'role', i.role, 'name', coalesce(i.name, (select name from desk.users where id = i.user_id)),
    'login', (select login from desk.users where id = i.user_id), 'company', (select name from desk.companies where id = i.company_id));
end $$;

create or replace function public.desk_accept_invite(p_invite text, p_login text, p_password text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare i desk.invites; u desk.users; l text;
begin
  select * into i from desk.invites where token_hash = desk.hash_token(coalesce(p_invite, '')) and used_at is null and expires_at > now() for update;
  if i.id is null then perform desk.fail('INVITE', 'Link jest nieważny lub wygasł. Poproś administratora o nowy.'); end if;
  perform desk.check_password(p_password);
  if i.kind = 'reset' then
    update desk.users set pass_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), failed = 0, locked_until = null where id = i.user_id returning * into u;
    delete from desk.sessions where user_id = u.id;
    perform desk.note(u.company_id, u.id, 'Ustawiono nowe hasło z linku administratora');
  else
    l := desk.clean_login(p_login);
    if exists (select 1 from desk.users where login = l) then perform desk.fail('LOGIN_TAKEN', 'Ten login jest już zajęty.'); end if;
    insert into desk.users(company_id, login, name, role, person_id, pass_hash)
    values (i.company_id, l, i.name, i.role, i.person_id, extensions.crypt(p_password, extensions.gen_salt('bf', 10))) returning * into u;
    perform desk.note(u.company_id, u.id, 'Nowe konto z zaproszenia: ' || u.name);
  end if;
  update desk.invites set used_at = now() where id = i.id;
  return jsonb_build_object('token', desk.start_session(u.id), 'user', desk.user_json(u));
end $$;

create or replace function public.desk_user_update(p_token text, p_user uuid, p_role text, p_active boolean, p_person text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token); t desk.users;
begin
  perform desk.require(u, array['admin']);
  select * into t from desk.users where id = p_user and company_id = u.company_id;
  if t.id is null then perform desk.fail('USER', 'Nie znaleziono użytkownika.'); end if;
  if p_role not in ('admin', 'manager', 'office', 'crew') then perform desk.fail('ROLE', 'Nieprawidłowa rola.'); end if;
  if t.id = u.id and (p_role <> 'admin' or not p_active) then perform desk.fail('SELF', 'Nie możesz odebrać sobie roli administratora ani wyłączyć własnego konta.'); end if;
  if p_role = 'crew' and coalesce(p_person, '') = '' then perform desk.fail('PERSON', 'Konto ekipy musi być powiązane z pracownikiem.'); end if;
  update desk.users set role = p_role, active = p_active, person_id = nullif(p_person, '') where id = t.id;
  if not p_active then delete from desk.sessions where user_id = t.id; end if;
  perform desk.note(u.company_id, u.id, 'Zmieniono konto: ' || t.name || ' → ' || p_role || case when p_active then '' else ', wyłączone' end);
end $$;

create or replace function public.desk_reset_link(p_token text, p_user uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token); t desk.users; tok text := desk.new_token('inv_');
begin
  perform desk.require(u, array['admin']);
  select * into t from desk.users where id = p_user and company_id = u.company_id;
  if t.id is null then perform desk.fail('USER', 'Nie znaleziono użytkownika.'); end if;
  delete from desk.invites where user_id = t.id and kind = 'reset' and used_at is null;
  insert into desk.invites(token_hash, company_id, kind, user_id, created_by, expires_at) values (desk.hash_token(tok), u.company_id, 'reset', t.id, u.id, now() + interval '2 days');
  perform desk.note(u.company_id, u.id, 'Link do zmiany hasła: ' || t.name);
  return jsonb_build_object('token', tok, 'expiresAt', now() + interval '2 days');
end $$;

create or replace function public.desk_recover(p_login text, p_code text, p_new text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users; h text;
begin
  select * into u from desk.users where login = lower(trim(coalesce(p_login, ''))) and role = 'admin';
  if u.id is null then perform desk.fail('RECOVER', 'Nieprawidłowy login lub kod odzyskiwania.'); end if;
  if u.locked_until is not null and u.locked_until > now() then perform desk.fail('LOCKED', 'Za dużo prób. Spróbuj ponownie za 15 minut.'); end if;
  select recovery_hash into h from desk.companies where id = u.company_id;
  if h is null or h <> extensions.crypt(upper(replace(coalesce(p_code, ''), '-', '')), h) then
    update desk.users set failed = failed + 1, locked_until = case when failed + 1 >= 5 then now() + interval '15 minutes' end where id = u.id;
    return jsonb_build_object('error', 'Nieprawidłowy login lub kod odzyskiwania.');
  end if;
  perform desk.check_password(p_new);
  update desk.users set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)), active = true where id = u.id;
  delete from desk.sessions where user_id = u.id;
  perform desk.note(u.company_id, u.id, 'Odzyskano dostęp administratora kodem odzyskiwania');
  return jsonb_build_object('token', desk.start_session(u.id), 'user', desk.user_json(u));
end $$;

create or replace function public.desk_new_recovery(p_token text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token); r text := upper(substr(encode(extensions.gen_random_bytes(10), 'hex'), 1, 16));
begin
  perform desk.require(u, array['admin']);
  update desk.companies set recovery_hash = extensions.crypt(r, extensions.gen_salt('bf', 8)) where id = u.company_id;
  perform desk.note(u.company_id, u.id, 'Wygenerowano nowy kod odzyskiwania');
  return substr(r, 1, 4) || '-' || substr(r, 5, 4) || '-' || substr(r, 9, 4) || '-' || substr(r, 13, 4);
end $$;

-- Which records a user may read: crews see only their own orders.
create or replace function desk.visible(u desk.users, r desk.records) returns boolean language sql stable security definer set search_path = '' as $$
  select u.role <> 'crew' or r.kind <> 'order' or r.deleted
    or r.data->>'assignment' = 'person:' || u.person_id
    or r.data->>'assignment' = 'team:' || coalesce((select p.data->>'teamId' from desk.records p where p.company_id = u.company_id and p.kind = 'person' and p.key = u.person_id), '-')
$$;

create or replace function public.desk_load(p_token text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token);
begin
  return jsonb_build_object('user', desk.user_json(u), 'rev', coalesce((select max(rev) from desk.records where company_id = u.company_id), 0),
    'records', coalesce((select jsonb_agg(jsonb_build_object('kind', r.kind, 'key', r.key, 'data', r.data))
      from desk.records r where r.company_id = u.company_id and not r.deleted and desk.visible(u, r)), '[]'::jsonb));
end $$;

create or replace function public.desk_changes(p_token text, p_since bigint) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token);
begin
  return jsonb_build_object('rev', coalesce((select max(rev) from desk.records where company_id = u.company_id), 0), 'role', u.role, 'active', u.active,
    'records', coalesce((select jsonb_agg(jsonb_build_object('kind', r.kind, 'key', r.key, 'data', r.data, 'deleted', r.deleted, 'by', r.updated_by))
      from (select * from desk.records where company_id = u.company_id and rev > coalesce(p_since, 0) order by rev limit 1000) r where desk.visible(u, r)), '[]'::jsonb));
end $$;

-- Saves changed records. p_changes: [{kind, key, data, deleted}]. Last write wins per record.
create or replace function public.desk_save(p_token text, p_changes jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  u desk.users := desk.auth(p_token);
  ch jsonb; k text; ky text; d jsonb; del boolean; old desk.records; scope_team text; n int; adjusted jsonb := '[]'::jsonb; r bigint;
begin
  if jsonb_typeof(p_changes) <> 'array' or jsonb_array_length(p_changes) > 600 then perform desk.fail('CHANGES', 'Nieprawidłowe dane do zapisu.'); end if;
  if u.role = 'crew' then
    select p.data->>'teamId' into scope_team from desk.records p where p.company_id = u.company_id and p.kind = 'person' and p.key = u.person_id;
  end if;
  for ch in select * from jsonb_array_elements(p_changes) loop
    k := ch->>'kind'; ky := ch->>'key'; d := ch->'data'; del := coalesce((ch->>'deleted')::boolean, false);
    if k is null or ky is null or (not del and jsonb_typeof(d) is distinct from 'object') then perform desk.fail('CHANGES', 'Nieprawidłowy rekord.'); end if;
    if pg_column_size(d) > 400000 then perform desk.fail('SIZE', 'Rekord jest za duży.'); end if;
    select * into old from desk.records where company_id = u.company_id and kind = k and key = ky for update;
    -- permissions
    if u.role = 'crew' then
      if k <> 'order' or del then perform desk.fail('FORBIDDEN', 'Ekipa może zmieniać tylko swoje zlecenia.'); end if;
      if old.key is null or not (old.data->>'assignment' in ('person:' || u.person_id, 'team:' || coalesce(scope_team, '-')))
         or not (d->>'assignment' in ('person:' || u.person_id, 'team:' || coalesce(scope_team, '-'))) then
        perform desk.fail('FORBIDDEN', 'To zlecenie nie jest przydzielone do Ciebie.');
      end if;
    elsif u.role = 'office' and k = 'doc' and ky = 'settings' then
      perform desk.fail('FORBIDDEN', 'Ustawienia może zmieniać kierownik lub administrator.');
    end if;
    -- new order numbers stay unique even when two people create orders at the same time
    if k = 'order' and not del and old.key is null and (d->>'number') is not null
       and exists (select 1 from desk.records where company_id = u.company_id and kind = 'order' and not deleted and (data->>'number')::int = (d->>'number')::int) then
      select coalesce(max((data->>'number')::int), 0) + 1 into n from desk.records where company_id = u.company_id and kind = 'order';
      d := jsonb_set(d, '{number}', to_jsonb(n));
      adjusted := adjusted || jsonb_build_object('kind', k, 'key', ky, 'data', d);
    end if;
    r := nextval('desk.rev_seq');
    insert into desk.records(company_id, kind, key, data, rev, deleted, updated_by, updated_at)
    values (u.company_id, k, ky, case when del then null else d end, r, del, u.id, now())
    on conflict (company_id, kind, key) do update set data = excluded.data, rev = excluded.rev, deleted = excluded.deleted, updated_by = excluded.updated_by, updated_at = now();
  end loop;
  return jsonb_build_object('rev', coalesce((select max(rev) from desk.records where company_id = u.company_id), 0), 'adjusted', adjusted);
end $$;

create or replace function public.desk_photo_put(p_token text, p_name text, p_base64 text) returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token); b bytea; new_id uuid; used bigint; quota int;
begin
  b := decode(coalesce(p_base64, ''), 'base64');
  if length(b) < 100 or length(b) > 2097152 then perform desk.fail('PHOTO', 'Zdjęcie jest puste lub większe niż 2 MB.'); end if;
  select c.photo_quota_mb into quota from desk.companies c where c.id = u.company_id;
  select coalesce(sum(ph.size), 0) into used from desk.photos ph where ph.company_id = u.company_id;
  if used + length(b) > quota::bigint * 1048576 then perform desk.fail('QUOTA', 'Wyczerpano miejsce na zdjęcia firmy (' || quota || ' MB). Skontaktuj się z administratorem.'); end if;
  insert into desk.photos(company_id, name, bytes, size, created_by) values (u.company_id, left(coalesce(p_name, 'zdjecie.jpg'), 120), b, length(b), u.id) returning photos.id into new_id;
  return new_id;
end $$;

create or replace function public.desk_photo_get(p_token text, p_id uuid) returns text language plpgsql volatile security definer set search_path = '' as $$
declare u desk.users := desk.auth(p_token); b bytea;
begin
  select ph.bytes into b from desk.photos ph where ph.id = p_id and ph.company_id = u.company_id;
  if b is null then perform desk.fail('PHOTO', 'Nie znaleziono zdjęcia.'); end if;
  return encode(b, 'base64');
end $$;

-- Only the public desk_* functions are callable by the app.
revoke all on all functions in schema desk from public, anon, authenticated;
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'desk\_%' loop
    execute format('revoke all on function %s from public', f.sig);
    execute format('grant execute on function %s to anon, authenticated', f.sig);
  end loop;
end $$;
