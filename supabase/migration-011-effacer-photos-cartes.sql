-- =====================================================================
--  SUNU CAMPUS — Migration 011 : effacer les photos de cartes après vérification
--  À exécuter une seule fois dans Supabase : SQL Editor > New query > Run
--
--  Une fois la carte validée ou refusée, la photo n'est plus utile :
--  le site la supprime du stockage. On garde seulement le numéro de carte
--  et la décision. Moins de données sensibles = moins de risques.
-- =====================================================================

-- 1. Le chemin de la photo peut maintenant être vide (photo effacée)
alter table public.verifications alter column photo_carte_path drop not null;

-- 2. Liste des étudiants dont la carte est traitée mais dont la photo est encore stockée
create or replace function public.photos_cartes_a_effacer()
returns table (user_id uuid)
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'Réservé aux administrateurs.';
  end if;
  return query
    select v.user_id from public.verifications v
     where v.traite_le is not null and v.photo_carte_path is not null;
end;
$$;

-- 3. Noter que les photos de ces étudiants ont été effacées du stockage
create or replace function public.oublier_photos_cartes(p_user_ids uuid[])
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'Réservé aux administrateurs.';
  end if;
  update public.verifications
     set photo_carte_path = null
   where user_id = any (p_user_ids) and traite_le is not null;
end;
$$;

revoke all on function public.photos_cartes_a_effacer() from public, anon;
revoke all on function public.oublier_photos_cartes(uuid[]) from public, anon;
grant execute on function public.photos_cartes_a_effacer() to authenticated;
grant execute on function public.oublier_photos_cartes(uuid[]) to authenticated;
