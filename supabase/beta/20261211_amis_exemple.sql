-- Base d'essai du bêta seulement (« Le Fanion bêta », xeftjlqxiztslnpxgocz). Ne pas appliquer à la vraie base.
-- « Finis la partie » (Francois, 11 décembre 2026) : les noms de trois vrais amis, soit d'autres testeurs du groupe commun.
-- Seulement des noms, et seulement pour quelqu'un qui en est membre. Les joueurs fictifs des mondes d'essai n'y sont jamais.
create function public.beta_amis() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(nom), '[]'::jsonb) from (
    select left(j.data->>'name', 60) as nom from joueurs j
    where j.group_id = 'gang-beta' and j.acct is not null and j.acct <> public.moi() and coalesce(j.data->>'name', '') not in ('', 'Testeur')
      and exists (select 1 from joueurs m where m.group_id = 'gang-beta' and m.acct = public.moi())
    order by (j.data->>'updatedAt')::bigint desc nulls last, j.id limit 3) x
$$;
revoke all on function public.beta_amis() from public, anon;
grant execute on function public.beta_amis() to authenticated;
