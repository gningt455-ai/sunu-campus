-- =====================================================================
--  SUNU CAMPUS — Migration 016 : espace COUD
-- =====================================================================
--  • Communiqués officiels du COUD, visibles par tout le monde (même sans
--    compte) une fois l'espace activé par l'administrateur.
--  • Comptes « COUD » : agents du bureau des communiqués. Ils ne peuvent
--    que publier dans cet espace (double authentification obligatoire).
--  • Tant que l'espace n'est pas activé, seuls l'admin et les comptes COUD
--    le voient (pour préparer et faire une démonstration).
-- =====================================================================

-- 1. Nouveau rôle
alter type public.role_utilisateur add value if not exists 'coud';

-- 2. Réglages du site (interrupteur de l'espace COUD, infos pratiques)
create table if not exists public.parametres (
  cle        text primary key,
  valeur     text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.parametres (cle, valeur) values
  ('espace_coud_actif', 'non'),
  ('infos_coud', '')
on conflict (cle) do nothing;

alter table public.parametres enable row level security;
revoke all on public.parametres from anon, authenticated;
grant select on public.parametres to anon, authenticated;
drop policy if exists "parametres lisibles" on public.parametres;
create policy "parametres lisibles" on public.parametres for select to anon, authenticated using (true);

-- 3. Qui est qui
create or replace function public.est_coud()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.profiles where id = auth.uid() and role::text = 'coud' and statut = 'verifie');
$$;

create or replace function public.espace_coud_actif()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce((select valeur = 'oui' from public.parametres where cle = 'espace_coud_actif'), false);
$$;

revoke all on function public.est_coud() from public;
revoke all on function public.espace_coud_actif() from public;
grant execute on function public.est_coud() to anon, authenticated;
grant execute on function public.espace_coud_actif() to anon, authenticated;

-- 4. Les communiqués
create table if not exists public.communiques (
  id         uuid primary key default gen_random_uuid(),
  auteur_id  uuid references public.profiles (id) on delete set null,
  titre      text not null check (char_length(titre) between 3 and 150),
  texte      text not null check (char_length(texte) between 3 and 5000),
  categorie  text not null check (categorie in ('urgence', 'restauration', 'hebergement', 'sante', 'sport_culture', 'autre')),
  image      text,                                   -- chemin dans le bucket « photos »
  epingle    boolean not null default false,
  prevenir   boolean not null default true,          -- notification (cloche) à tous les étudiants
  vues       integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists communiques_liste_idx on public.communiques (epingle desc, created_at desc);

drop trigger if exists communiques_updated_at on public.communiques;
create trigger communiques_updated_at before update on public.communiques
  for each row execute function public.maj_updated_at();

alter table public.communiques enable row level security;
revoke all on public.communiques from anon, authenticated;
grant select on public.communiques to anon, authenticated;
grant insert, update, delete on public.communiques to authenticated;

drop policy if exists "communiques lisibles" on public.communiques;
create policy "communiques lisibles" on public.communiques for select to authenticated
  using (public.espace_coud_actif() or public.est_coud() or public.est_admin());
drop policy if exists "communiques lisibles (visiteurs)" on public.communiques;
create policy "communiques lisibles (visiteurs)" on public.communiques for select to anon
  using (public.espace_coud_actif());

drop policy if exists "communiques geres par le coud" on public.communiques;
create policy "communiques geres par le coud" on public.communiques for all to authenticated
  using (public.est_coud() or public.est_admin())
  with check (public.est_coud() or public.est_admin());

-- 5. Statistiques : « vu par N étudiants » (un étudiant connecté compte une seule fois)
create table if not exists public.communiques_vues (
  communique_id uuid not null references public.communiques (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  primary key (communique_id, user_id)
);
alter table public.communiques_vues enable row level security;
revoke all on public.communiques_vues from anon, authenticated;

create or replace function public.enregistrer_vue_communique(p_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  insert into public.communiques_vues (communique_id, user_id) values (p_id, auth.uid())
  on conflict do nothing;
  if found then
    perform set_config('sunu.garder_date', 'on', true);
    update public.communiques set vues = vues + 1 where id = p_id;
    perform set_config('sunu.garder_date', 'off', true);
  end if;
end;
$$;
revoke all on function public.enregistrer_vue_communique(uuid) from public, anon;
grant execute on function public.enregistrer_vue_communique(uuid) to authenticated;

-- 6. Notifications : un communiqué prévient tous les étudiants (cloche seulement, jamais d'e-mail de masse)
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('carte_a_verifier', 'carte_trouvee', 'message', 'coud'));

drop trigger if exists notifications_email on public.notifications;
create trigger notifications_email
  after insert on public.notifications
  for each row when (new.type <> 'coud')
  execute function public.demander_email_notification();

create or replace function public.notifier_communique()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.prevenir and public.espace_coud_actif() then
    insert into public.notifications (user_id, type, titre, texte, lien)
    select p.id, 'coud',
           left(case when new.categorie = 'urgence' then 'COUD · Urgent : ' else 'COUD : ' end || new.titre, 120),
           left(new.texte, 300),
           '/coud/' || new.id
      from public.profiles p
     where p.statut in ('verifie', 'en_attente') and p.id is distinct from new.auteur_id;
  end if;
  return new;
end;
$$;
drop trigger if exists communiques_notifier on public.communiques;
create trigger communiques_notifier after insert on public.communiques
  for each row execute function public.notifier_communique();

-- 7. Les photos des communiqués : un compte COUD peut envoyer dans son dossier
drop policy if exists "photos : envoyer (coud)" on storage.objects;
create policy "photos : envoyer (coud)" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.est_coud());

-- 8. Administration : activer l'espace, modifier les infos pratiques, gérer les comptes COUD
create or replace function public.definir_parametre(p_cle text, p_valeur text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if p_cle = 'espace_coud_actif' and not public.est_admin() then
    raise exception 'Réservé à l''administrateur.';
  end if;
  if p_cle = 'infos_coud' and not (public.est_admin() or public.est_coud()) then
    raise exception 'Réservé au COUD.';
  end if;
  if p_cle not in ('espace_coud_actif', 'infos_coud') then
    raise exception 'Réglage inconnu.';
  end if;
  update public.parametres set valeur = left(p_valeur, 5000), updated_at = now() where cle = p_cle;
end;
$$;

-- L'admin donne (ou retire) le rôle COUD à un compte, à partir de son adresse e-mail
create or replace function public.definir_compte_coud(p_email text, p_actif boolean)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.est_admin() then
    raise exception 'Réservé à l''administrateur.';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'Aucun compte avec cette adresse. Crée-le d''abord dans Supabase (Authentication → Add user).';
  end if;
  if exists (select 1 from public.profiles where id = v_id and role::text = 'admin') then
    raise exception 'Ce compte est administrateur.';
  end if;
  if p_actif then
    insert into public.profiles (id, prenom, nom) values (v_id, 'Bureau', 'COUD') on conflict (id) do nothing;
    update public.profiles set role = 'coud'::text::public.role_utilisateur, statut = 'verifie', prenom = 'Bureau', nom = 'COUD' where id = v_id;
  else
    update public.profiles set role = 'etudiant', statut = 'bloque' where id = v_id and role::text = 'coud';
  end if;
  return v_id::text;
end;
$$;

create or replace function public.comptes_coud()
returns table (id uuid, email text, prenom text, nom text)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'Réservé à l''administrateur.';
  end if;
  return query
    select p.id, u.email::text, p.prenom, p.nom
      from public.profiles p join auth.users u on u.id = p.id
     where p.role::text = 'coud'
     order by u.email;
end;
$$;

revoke all on function public.definir_parametre(text, text) from public, anon;
revoke all on function public.definir_compte_coud(text, boolean) from public, anon;
revoke all on function public.comptes_coud() from public, anon;
grant execute on function public.definir_parametre(text, text) to authenticated;
grant execute on function public.definir_compte_coud(text, boolean) to authenticated;
grant execute on function public.comptes_coud() to authenticated;

-- 9. Les photos des communiqués comptent parmi les photos utilisées (nettoyage)
create or replace function public.photos_utilisees()
returns table (chemin text)
language sql stable security definer
set search_path = ''
as $$
  select unnest(photos) from public.annonces
  union select unnest(photos) from public.logements
  union select couverture from public.histoires
  union select unnest(photos) from public.histoires
  union select photo from public.objets where photo is not null
  union select image from public.communiques where image is not null;
$$;
revoke all on function public.photos_utilisees() from public, anon, authenticated;
