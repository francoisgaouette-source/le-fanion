-- Les anciens joueurs d'un groupe (nom et cellulaire) sortent des données partagées du groupe, lisibles et modifiables par tout membre :
-- une table à part, seulement pour le propriétaire (Francois, dossier 5184cccc approuvé le 24 décembre 2026 ; ChatGPT, dossier 7afb153f).
-- D'abord la base d'essai du bêta ; la vraie base demandera une décision à part, au moment de « publie ». Idempotente, à lancer d'un seul bloc.
begin;
lock table public.donnees_groupe in share row exclusive mode;

create table if not exists public.anciens_joueurs (
  id text primary key,
  group_id text not null references public.groupes(id) on delete cascade,
  name text not null default '',
  phone text not null default '',              -- 10 chiffres
  retire_le bigint not null default 0          -- millisecondes, comme dans l'app
);
create index if not exists anciens_joueurs_groupe on public.anciens_joueurs (group_id);
alter table public.anciens_joueurs enable row level security;
revoke all on public.anciens_joueurs from anon, authenticated;
grant select, delete on public.anciens_joueurs to authenticated;
drop policy if exists lire on public.anciens_joueurs;
create policy lire on public.anciens_joueurs for select to authenticated using (public.proprio(group_id));
drop policy if exists effacer on public.anciens_joueurs;
create policy effacer on public.anciens_joueurs for delete to authenticated using (public.proprio(group_id));

-- Le transfert : la même ligne donne toujours le même id, donc jamais de doublon si on relance
insert into public.anciens_joueurs (id, group_id, name, phone, retire_le)
select md5(concat_ws('|', d.group_id, x->>'name', x->>'phone', x->>'retireLe')), d.group_id, coalesce(x->>'name', ''),
       regexp_replace(regexp_replace(coalesce(x->>'phone', ''), '\D', '', 'g'), '^1(\d{10})$', '\1'),
       case when jsonb_typeof(x->'retireLe') = 'number' then trunc((x->>'retireLe')::numeric)::bigint else 0 end
from public.donnees_groupe d
cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'joueursRetires') = 'array' then d.data->'joueursRetires' else '[]'::jsonb end) x
where jsonb_typeof(x) = 'object'
on conflict (id) do nothing;

-- Le filtre : d'où que vienne l'écriture (une vieille page restée ouverte, un membre), la liste n'entre plus dans les données partagées
create or replace function public.sans_anciens_joueurs() returns trigger language plpgsql set search_path = '' as $$
begin
  if jsonb_typeof(new.data) = 'object' then new.data := new.data - 'joueursRetires'; end if;
  return new;
end $$;
drop trigger if exists sans_anciens_joueurs on public.donnees_groupe;
create trigger sans_anciens_joueurs before insert or update on public.donnees_groupe for each row execute function public.sans_anciens_joueurs();
update public.donnees_groupe set data = data - 'joueursRetires' where jsonb_typeof(data) = 'object' and data ? 'joueursRetires';

-- Remettre un ancien joueur : tout ou rien. L'id du joueur vient de l'id de l'ancien : un deuxième appel rend le même joueur (deja = true).
-- Un joueur du groupe a déjà ce cellulaire : rien n'est créé, et l'ancien reste dans la liste (le propriétaire décide).
create or replace function public.remettre_ancien(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.anciens_joueurs; j text := 'ancien-' || p_id; v text; t bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  select * into a from public.anciens_joueurs where id = p_id for update;
  if a.id is null then
    select id into v from public.joueurs where id = j and public.proprio(group_id);
    if v is null then raise exception 'Seul l’organisateur remet un joueur.' using errcode = '42501'; end if;
    return jsonb_build_object('id', v, 'deja', true);
  end if;
  if not coalesce(public.proprio(a.group_id), false) then raise exception 'Seul l’organisateur remet un joueur.' using errcode = '42501'; end if;
  if length(a.phone) = 10 then
    select player_id into v from public.telephones where group_id = a.group_id and phone = a.phone limit 1;
    if v is not null then return jsonb_build_object('id', v, 'deja', true); end if;
  end if;
  insert into public.joueurs (id, group_id, data) values (j, a.group_id, jsonb_build_object('id', j, 'name', a.name, 'groupId', a.group_id, 'membre', false, 'createdAt', t, 'updatedAt', t)
    || case when length(a.phone) = 10 then jsonb_build_object('phoneHint', right(a.phone, 2)) else '{}'::jsonb end);
  if length(a.phone) = 10 then insert into public.telephones (player_id, group_id, phone, e164) values (j, a.group_id, a.phone, '+1' || a.phone); end if;
  delete from public.anciens_joueurs where id = a.id;
  return jsonb_build_object('id', j, 'deja', false);
end $$;
revoke all on function public.remettre_ancien(text) from public, anon;
grant execute on function public.remettre_ancien(text) to authenticated;
commit;
