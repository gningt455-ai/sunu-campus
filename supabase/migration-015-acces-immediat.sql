-- =====================================================================
--  SUNU CAMPUS — Migration 015 : accès complet dès l'inscription
-- =====================================================================
--  Un étudiant dont la carte est en attente de vérification peut tout
--  faire (publier, envoyer des messages…). Si l'admin refuse sa carte,
--  son compte passe en « refusé » et il perd l'accès.
-- =====================================================================

create or replace function public.est_verifie()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and statut in ('verifie', 'en_attente')
  );
$$;
