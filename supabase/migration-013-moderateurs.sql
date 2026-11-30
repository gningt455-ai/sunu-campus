-- =====================================================================
--  SUNU CAMPUS — Migration 013 : rôle « modérateur »
-- =====================================================================
--  Un modérateur est un étudiant de confiance nommé par l'admin. Il peut :
--   • valider ou refuser les cartes des étudiants ;
--   • traiter les signalements (supprimer le contenu ou ignorer).
--  Il ne peut PAS : voir l'auteur des messages anonymes, bloquer un compte,
--  gérer les lieux / Campus / le nettoyage, ni nommer d'autres modérateurs.
-- =====================================================================

-- 1. Nouveau rôle
alter type public.role_utilisateur add value if not exists 'moderateur';

-- 2. Admin ou modérateur (role::text : le nouveau rôle est utilisable tout de suite)
create or replace function public.est_moderateur()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role::text in ('admin', 'moderateur') and statut = 'verifie'
  );
$$;

-- 3. L'admin nomme ou retire un modérateur
create or replace function public.definir_moderateur(p_user_id uuid, p_moderateur boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'Réservé à l''administrateur.';
  end if;
  if p_moderateur then
    update public.profiles set role = 'moderateur'::text::public.role_utilisateur
     where id = p_user_id and role::text = 'etudiant' and statut = 'verifie';
    if not found then
      raise exception 'Seul un étudiant vérifié peut devenir modérateur.';
    end if;
  else
    update public.profiles set role = 'etudiant'
     where id = p_user_id and role::text = 'moderateur';
  end if;
end;
$$;

-- 4. Aperçu des contenus signalés (sans l'auteur des messages anonymes pour un modérateur)
create or replace function public.apercus_signalements()
returns table (type_contenu text, contenu_id uuid, apercu text, lien text, statut text,
               auteur_id uuid, auteur_nom text, auteur_statut text)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_admin boolean := public.est_admin();
begin
  if not public.est_moderateur() then
    raise exception 'Réservé à l''équipe de modération.';
  end if;
  return query
  with c as (
    select distinct s.type_contenu::text as t, s.contenu_id as id
      from public.signalements s where s.statut = 'en_attente'
  ), x as (
    select 'annonce' t, a.id, a.titre apercu, '/annonces/' || a.id lien, a.statut::text st, a.auteur_id
      from public.annonces a join c on c.t = 'annonce' and c.id = a.id
    union all
    select 'objet', o.id, case when o.nom_sur_carte is not null then o.titre || ' — au nom de ' || o.nom_sur_carte else o.titre end,
           '/objets/' || o.id, o.statut::text, o.auteur_id
      from public.objets o join c on c.t = 'objet' and c.id = o.id
    union all
    select 'publication', p.id, p.texte, '/mur/' || p.id, p.statut::text, p.auteur_id
      from public.publications p join c on c.t = 'publication' and c.id = p.id
    union all
    select 'commentaire', m.id, m.texte, '/mur/' || m.publication_id, m.statut::text, m.auteur_id
      from public.commentaires m join c on c.t = 'commentaire' and c.id = m.id
  )
  select x.t, x.id, x.apercu, x.lien, x.st,
         case when v_admin or x.t not in ('publication', 'commentaire') then x.auteur_id end,
         case when v_admin or x.t not in ('publication', 'commentaire') then p.prenom || ' ' || p.nom end,
         case when v_admin or x.t not in ('publication', 'commentaire') then p.statut::text end
    from x left join public.profiles p on p.id = x.auteur_id;
end;
$$;

revoke all on function public.est_moderateur() from public, anon;
revoke all on function public.definir_moderateur(uuid, boolean) from public, anon;
revoke all on function public.apercus_signalements() from public, anon;
grant execute on function public.est_moderateur() to authenticated;
grant execute on function public.definir_moderateur(uuid, boolean) to authenticated;
grant execute on function public.apercus_signalements() to authenticated;

-- 5. Fonctions ouvertes aux modérateurs
create or replace function public.traiter_verification(p_user_id uuid, p_accepte boolean, p_motif text default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.est_moderateur() then
    raise exception 'Réservé à l''équipe de modération.';
  end if;
  -- Un modérateur ne traite que les cartes des étudiants (ni la sienne, ni celle d'un admin ou d'un autre modérateur)
  if not public.est_admin() and exists (
    select 1 from public.profiles where id = p_user_id and (role::text <> 'etudiant' or id = auth.uid())
  ) then
    raise exception 'Seul l''administrateur peut traiter cette carte.';
  end if;

  update public.verifications
  set motif_refus = case when p_accepte then null else p_motif end,
      traite_par  = auth.uid(),
      traite_le   = now()
  where user_id = p_user_id;

  update public.profiles
  set statut = case when p_accepte then 'verifie'::public.statut_compte else 'refuse'::public.statut_compte end
  where id = p_user_id;
end;
$$;

create or replace function public.demande_verification()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.est_moderateur() then
    new.motif_refus := null;
    new.traite_par  := null;
    new.traite_le   := null;
    update public.profiles set statut = 'en_attente'
    where id = new.user_id and statut = 'refuse';
  end if;
  return new;
end;
$$;

create or replace function public.traiter_signalement(p_signalement_id uuid, p_supprimer boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  s public.signalements;
begin
  if not public.est_moderateur() then
    raise exception 'Réservé à l''équipe de modération.';
  end if;

  select * into s from public.signalements where id = p_signalement_id;
  if not found then
    raise exception 'Signalement introuvable.';
  end if;

  perform set_config('sunu.moderation_auto', 'on', true);
  if p_supprimer then
    case s.type_contenu::text
      when 'annonce'     then update public.annonces     set statut = 'masquee' where id = s.contenu_id;
      when 'logement'    then update public.logements    set statut = 'masque'  where id = s.contenu_id;
      when 'objet'       then update public.objets       set statut = 'masque'  where id = s.contenu_id;
      when 'publication' then update public.publications set statut = 'masquee' where id = s.contenu_id;
      when 'commentaire' then update public.commentaires set statut = 'masquee' where id = s.contenu_id;
      when 'message'     then delete from public.messages where id = s.contenu_id;
      else null;
    end case;
  else
    case s.type_contenu::text
      when 'annonce'     then update public.annonces     set statut = 'en_ligne' where id = s.contenu_id and statut = 'masquee';
      when 'logement'    then update public.logements    set statut = 'en_ligne' where id = s.contenu_id and statut = 'masque';
      when 'objet'       then update public.objets       set statut = 'en_cours' where id = s.contenu_id and statut = 'masque';
      when 'publication' then update public.publications set statut = 'visible'  where id = s.contenu_id;
      when 'commentaire' then update public.commentaires set statut = 'visible'  where id = s.contenu_id;
      else null;
    end case;
  end if;
  perform set_config('sunu.moderation_auto', 'off', true);

  update public.signalements
  set statut     = case when p_supprimer then 'traite'::public.statut_signalement else 'ignore'::public.statut_signalement end,
      traite_par = auth.uid(),
      traite_le  = now()
  where type_contenu = s.type_contenu and contenu_id = s.contenu_id and statut = 'en_attente';
end;
$$;

create or replace function public.oublier_photos_cartes(p_user_ids uuid[])
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.est_moderateur() then
    raise exception 'Réservé à l''équipe de modération.';
  end if;
  update public.verifications
     set photo_carte_path = null
   where user_id = any (p_user_ids) and traite_le is not null;
end;
$$;

create or replace function public.notifier_carte_a_verifier()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_nb int;
  v_admin uuid;
begin
  if new.traite_le is not null then
    return new;                       -- décision de l'admin, pas une nouvelle demande
  end if;
  if tg_op = 'UPDATE' and old.photo_carte_path is not distinct from new.photo_carte_path
     and old.numero_carte is not distinct from new.numero_carte then
    return new;
  end if;

  select count(*) into v_nb from public.verifications where traite_le is null;

  for v_admin in select id from public.profiles where role::text in ('admin', 'moderateur') and statut = 'verifie' loop
    perform public.notifier(
      v_admin, 'carte_a_verifier',
      case when v_nb > 1 then v_nb || ' cartes à vérifier' else '1 carte à vérifier' end,
      'Un étudiant attend la validation de sa carte.',
      '/admin');
  end loop;
  return new;
end;
$$;

-- 6. Accès aux demandes, aux photos de cartes et aux signalements
drop policy if exists "voir ma demande ou admin" on public.verifications;
create policy "voir ma demande ou admin" on public.verifications
  for select to authenticated using (user_id = auth.uid() or public.est_moderateur());

drop policy if exists "mes signalements ou admin" on public.signalements;
create policy "mes signalements ou admin" on public.signalements
  for select to authenticated using (auteur_id = auth.uid() or public.est_moderateur());

drop policy if exists "cartes : voir la mienne ou admin" on storage.objects;
create policy "cartes : voir la mienne ou admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'cartes' and ((storage.foldername(name))[1] = auth.uid()::text or public.est_moderateur()));

drop policy if exists "cartes : supprimer (admin)" on storage.objects;
create policy "cartes : supprimer (admin)" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cartes' and public.est_moderateur());
