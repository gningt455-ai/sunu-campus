-- =====================================================================
--  SUNU CAMPUS — Migration 014 : double authentification obligatoire
-- =====================================================================
--  Les droits d'administrateur et de modérateur ne marchent que si la
--  connexion a été confirmée avec le code du téléphone (niveau « aal2 »).
--  Avec le mot de passe seul, le compte se comporte comme un étudiant normal.
--
--  ⚠️ À lancer APRÈS avoir activé la double authentification sur ton compte
--     (page /securite du site).
-- =====================================================================

create or replace function public.est_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (
       select 1 from public.profiles
       where id = auth.uid() and role = 'admin' and statut = 'verifie'
     );
$$;

create or replace function public.est_moderateur()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (
       select 1 from public.profiles
       where id = auth.uid() and role::text in ('admin', 'moderateur') and statut = 'verifie'
     );
$$;
