-- Remplacer un joueur (10 décembre 2026) : prendre une place dans une partie, une réponse à la fois.
-- La ligne de l'invitation est verrouillée : si deux joueurs confirment en même temps, un seul a la place.
-- Droits : ceux de la personne connectée (règles de la table offres).
-- Base d'essai : 10 décembre 2026. Vraie base : au moment de « publie ».
create or replace function public.offre_prendre_place(p_id text, p_dt text, p_cle text, p_rep jsonb)
returns jsonb language plpgsql set search_path to 'public' as $$
declare o jsonb; fs jsonb; i int; n int; places int; nom text := p_rep->>'name'; pris boolean := false;
begin
  if p_cle !~ '^rep_' or coalesce(nom, '') = '' or p_dt !~ '^[0-9]+$' then raise exception 'Réponse invalide.'; end if;
  select data into o from offres where id = p_id for update;
  if not found then raise exception 'Invitation introuvable.'; end if;
  if not (coalesce(o->'dates', '[]') @> jsonb_build_array(p_dt::bigint)) then raise exception 'Date invalide.'; end if;
  if coalesce(o->p_cle->'dates', '[]') @> jsonb_build_array(p_dt::bigint) then return jsonb_build_object('ok', true, 'offre', o); end if;
  places := coalesce(nullif(regexp_replace(coalesce(o->>'departs', ''), '[^0-9]', '', 'g'), '')::int, 0) * 4;
  select count(*) into n from jsonb_each(o) e where e.key like 'rep\_%' and jsonb_typeof(e.value) = 'object' and coalesce(e.value->'dates', '[]') @> jsonb_build_array(p_dt::bigint);
  fs := o->'foursomes'->p_dt;
  if jsonb_typeof(fs) = 'array' and jsonb_array_length(fs) > 0 then
    for i in 0 .. jsonb_array_length(fs) - 1 loop
      if not pris and jsonb_array_length(coalesce(fs->i->'joueurs', '[]')) < 4 then
        fs := jsonb_set(fs, array[i::text, 'joueurs'], coalesce(fs->i->'joueurs', '[]') || to_jsonb(nom));
        if coalesce(fs->i->>'responsable', '') = '' then fs := jsonb_set(fs, array[i::text, 'responsable'], to_jsonb(nom)); end if;
        pris := true;
      end if;
    end loop;
    if not pris and n < places and (select sum(jsonb_array_length(coalesce(x->'joueurs', '[]'))) from jsonb_array_elements(fs) x) < places then
      fs := fs || jsonb_build_array(jsonb_build_object('joueurs', jsonb_build_array(nom), 'responsable', nom)); pris := true;
    end if;
    if not pris then return jsonb_build_object('ok', false); end if;
    o := jsonb_set(o, array['foursomes', p_dt], fs);
  elsif (places > 0 and n >= places) or (places = 0 and n % 4 = 0) then
    return jsonb_build_object('ok', false);
  end if;
  o := jsonb_set(o, array[p_cle], p_rep, true);
  update offres set data = o where id = p_id;
  return jsonb_build_object('ok', true, 'offre', o);
end $$;
revoke all on function public.offre_prendre_place(text, text, text, jsonb) from public, anon;
grant execute on function public.offre_prendre_place(text, text, text, jsonb) to authenticated;
