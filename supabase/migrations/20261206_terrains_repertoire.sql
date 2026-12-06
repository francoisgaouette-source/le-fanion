-- Répertoire des terrains de golf du Québec, préparé par Samuel pour la console de L'Établi (6 décembre 2026).
-- Une ligne par club trouvé : accès (public, semi-privé, privé), adresse, site, photo et descriptif proposés.
-- Rien ici n'est vu par l'app : un club entre dans la banque (table terrains) seulement après vérification
-- dans la console. Lu et changé seulement par console-pont (clé de service) : aucune règle d'accès ouverte.
create table if not exists public.terrains_repertoire (
  id text primary key check (id ~ '^[a-z0-9-]{2,90}$'),
  region text not null,
  statut text not null default 'a_verifier' check (statut in ('a_verifier', 'en_banque', 'ecarte')),
  data jsonb not null default '{}',
  cree timestamptz not null default now(),
  maj timestamptz not null default now()
);
create index if not exists terrains_repertoire_region on public.terrains_repertoire (region);
alter table public.terrains_repertoire enable row level security;
revoke all on public.terrains_repertoire from anon, authenticated;
