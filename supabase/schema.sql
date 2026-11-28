-- THIAP EVENTS - Schéma de base de données
-- À exécuter une seule fois dans Supabase > SQL Editor

create extension if not exists pgcrypto with schema extensions;

create table if not exists agents (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  full_name text,
  password_hash text not null,
  role text not null default 'agent' check (role in ('agent','admin')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text unique not null,
  password_hash text not null,
  status text not null default 'NON_UTILISE' check (status in ('NON_UTILISE','UTILISE','ANNULE')),
  used_at timestamptz,
  used_by uuid references agents(id),
  buyer_name text,
  buyer_phone text,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists validations (
  id bigserial primary key,
  ticket_code text not null,
  agent_id uuid references agents(id),
  result text not null,
  created_at timestamptz not null default now()
);

-- Sécurité : aucune lecture directe depuis le navigateur. Seul le serveur (clé service) accède aux données.
alter table agents enable row level security;
alter table tickets enable row level security;
alter table validations enable row level security;

create or replace function public.create_ticket(p_code text, p_password text)
returns void language sql security definer set search_path = public, extensions as $$
  insert into tickets(ticket_code, password_hash)
  values (p_code, crypt(p_password, gen_salt('bf', 8)))
  on conflict (ticket_code) do nothing;
$$;

create or replace function public.reset_ticket_password(p_code text, p_password text)
returns void language sql security definer set search_path = public, extensions as $$
  update tickets set password_hash = crypt(p_password, gen_salt('bf', 8)),
         failed_attempts = 0, locked_until = null
  where ticket_code = p_code;
$$;

-- VALIDATION ATOMIQUE : le verrou "for update" garantit qu'un seul agent peut valider un ticket
create or replace function public.validate_ticket(p_code text, p_password text, p_agent uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  t tickets%rowtype;
  who text;
begin
  select * into t from tickets where ticket_code = p_code for update;

  if not found then
    insert into validations(ticket_code, agent_id, result) values (p_code, p_agent, 'INVALIDE');
    return jsonb_build_object('result','INVALIDE');
  end if;

  if t.locked_until is not null and t.locked_until > now() then
    insert into validations(ticket_code, agent_id, result) values (p_code, p_agent, 'BLOQUE');
    return jsonb_build_object('result','BLOQUE','until',t.locked_until);
  end if;

  if t.password_hash <> crypt(p_password, t.password_hash) then
    update tickets set
      failed_attempts = case when failed_attempts + 1 >= 5 then 0 else failed_attempts + 1 end,
      locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end
    where id = t.id;
    insert into validations(ticket_code, agent_id, result) values (p_code, p_agent, 'INVALIDE');
    return jsonb_build_object('result','INVALIDE');
  end if;

  if t.status = 'ANNULE' then
    insert into validations(ticket_code, agent_id, result) values (p_code, p_agent, 'ANNULE');
    return jsonb_build_object('result','ANNULE');
  end if;

  if t.status = 'UTILISE' then
    select coalesce(full_name, username) into who from agents where id = t.used_by;
    insert into validations(ticket_code, agent_id, result) values (p_code, p_agent, 'DEJA_UTILISE');
    return jsonb_build_object('result','DEJA_UTILISE','used_at',t.used_at,'agent',who);
  end if;

  update tickets set status='UTILISE', used_at=now(), used_by=p_agent, failed_attempts=0 where id = t.id;
  insert into validations(ticket_code, agent_id, result) values (p_code, p_agent, 'VALIDE');
  return jsonb_build_object('result','VALIDE');
end $$;

revoke all on function public.create_ticket(text,text) from public, anon, authenticated;
revoke all on function public.reset_ticket_password(text,text) from public, anon, authenticated;
revoke all on function public.validate_ticket(text,text,uuid) from public, anon, authenticated;
