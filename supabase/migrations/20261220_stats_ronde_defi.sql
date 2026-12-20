-- Le défi de Samuel (Francois, 20 décembre 2026 : « Oui, développe-le ») : moins de doubles bogueys ou pire, par trou.
-- Le défi est figé sur la ligne de la ronde de référence (uid, game_id), privée comme le reste de stats_ronde.
-- Base d'essai d'abord (avec le changement sur beta), la vraie base au moment de « publie ».
-- « Télécharger mes données » le comprend déjà : mes_donnees() exporte toute la ligne de stats_ronde.
alter table public.stats_ronde add column if not exists defi jsonb check (defi is null or (jsonb_typeof(defi) = 'object' and pg_column_size(defi) < 4000));
create index if not exists stats_ronde_defi_idx on public.stats_ronde (uid, cree_le desc) where defi is not null;
