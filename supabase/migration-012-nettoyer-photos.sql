-- =====================================================================
--  SUNU CAMPUS — Migration 012 : nettoyer les photos inutiles
-- =====================================================================
--  Libère de la place dans le stockage (1 Go gratuit) :
--   • photos des annonces vendues depuis plus de 14 jours (elles ne
--     sont plus affichées dans la liste) ;
--   • photos « orphelines » : fichiers qui ne sont plus liés à aucune
--     annonce, aucun logement, aucune histoire, aucun objet
--     (ex. envoi interrompu, contenu supprimé).
--  Un fichier de moins de 24 h n'est jamais considéré comme orphelin :
--  il peut être en train d'être publié.
-- =====================================================================

-- 1. Permettre de modifier une ligne sans changer sa date de mise à jour
--    (sinon une vieille annonce vendue réapparaîtrait comme « vendue récemment »)
create or replace function public.maj_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_setting('sunu.garder_date', true) = 'on' then
    new.updated_at := old.updated_at;
  else
    new.updated_at := now();
  end if;
  return new;
end;
$$;

-- 2. Toutes les photos encore utilisées quelque part
create or replace function public.photos_utilisees()
returns table (chemin text)
language sql stable security definer
set search_path = ''
as $$
  select unnest(photos) from public.annonces
  union select unnest(photos) from public.logements
  union select couverture from public.histoires
  union select unnest(photos) from public.histoires
  union select photo from public.objets where photo is not null;
$$;
revoke all on function public.photos_utilisees() from public, anon, authenticated;

-- 3. Combien de photos peut-on effacer ? (pour l'encadré de l'admin)
create or replace function public.nb_photos_a_nettoyer()
returns integer
language plpgsql stable security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if not public.est_admin() then
    raise exception 'Réservé à l''administrateur.';
  end if;

  select
    (select coalesce(sum(cardinality(a.photos)), 0)
       from public.annonces a
      where a.statut = 'vendue' and a.updated_at < now() - interval '14 days'
        and cardinality(a.photos) > 0)
  + (select count(*)
       from storage.objects o
      where o.bucket_id = 'photos'
        and o.created_at < now() - interval '1 day'
        and o.name not in (select u.chemin from public.photos_utilisees() u where u.chemin is not null))
  into n;
  return n;
end;
$$;

-- 4. Nettoyage : retire les photos des vieilles annonces vendues et
--    renvoie la liste des fichiers à effacer du stockage
create or replace function public.preparer_nettoyage_photos()
returns table (chemin text)
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'Réservé à l''administrateur.';
  end if;

  -- a) Les annonces vendues depuis plus de 14 jours ne gardent plus leurs photos
  perform set_config('sunu.garder_date', 'on', true);
  update public.annonces a
     set photos = '{}'
   where a.statut = 'vendue'
     and a.updated_at < now() - interval '14 days'
     and cardinality(a.photos) > 0;
  perform set_config('sunu.garder_date', 'off', true);

  -- b) Tous les fichiers qui ne sont plus utilisés (dont ceux qu'on vient de détacher)
  return query
    select o.name
      from storage.objects o
     where o.bucket_id = 'photos'
       and o.created_at < now() - interval '1 day'
       and o.name not in (select u.chemin from public.photos_utilisees() u where u.chemin is not null)
     limit 1000;
end;
$$;

revoke all on function public.nb_photos_a_nettoyer() from public, anon;
revoke all on function public.preparer_nettoyage_photos() from public, anon;
grant execute on function public.nb_photos_a_nettoyer() to authenticated;
grant execute on function public.preparer_nettoyage_photos() to authenticated;
