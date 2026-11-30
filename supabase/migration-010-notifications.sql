-- =====================================================================
--  SUNU CAMPUS — Migration 010 : notifications (cloche + e-mails)
--  À exécuter une seule fois dans Supabase : SQL Editor > New query > Run
--
--  Trois notifications :
--    • carte_a_verifier : un étudiant envoie sa carte → les administrateurs
--    • carte_trouvee    : une carte à son nom est déclarée trouvée → l'étudiant
--    • message          : nouveau message reçu → le destinataire
--
--  Les e-mails sont envoyés par le site (route /api/notifications/email),
--  appelé par la base grâce à l'extension pg_net. L'adresse et le mot de
--  passe de cet appel sont rangés dans le coffre-fort (Vault) de Supabase :
--  voir le guide d'installation, étape 2.
-- =====================================================================

create extension if not exists pg_net;

-- 1. La table des notifications ---------------------------------------
create table if not exists public.notifications (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  type            text not null check (type in ('carte_a_verifier', 'carte_trouvee', 'message')),
  titre           text not null check (char_length(titre) <= 120),
  texte           text check (char_length(texte) <= 300),
  lien            text not null check (lien like '/%'),
  lu              boolean not null default false,
  email_envoye_le timestamptz,
  created_at      timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, lu, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "mes notifications" on public.notifications;
create policy "mes notifications" on public.notifications
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "marquer mes notifications" on public.notifications;
create policy "marquer mes notifications" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "supprimer mes notifications" on public.notifications;
create policy "supprimer mes notifications" on public.notifications
  for delete to authenticated using (user_id = auth.uid());

-- Les étudiants peuvent seulement lire, marquer « lu » et supprimer.
-- Les notifications sont créées uniquement par les déclencheurs ci-dessous.
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (lu) on public.notifications to authenticated;
grant all on public.notifications to service_role;

-- 2. Créer ou rafraîchir une notification ------------------------------
-- Une seule notification non lue par lien : un nouveau message dans la même
-- conversation met à jour la notification existante au lieu d'en créer une autre
-- (pas de pluie de notifications, pas de pluie d'e-mails).
create or replace function public.notifier(p_user uuid, p_type text, p_titre text, p_texte text, p_lien text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.notifications
     set titre = p_titre, texte = p_texte, created_at = now()
   where user_id = p_user and lien = p_lien and not lu;
  if not found then
    insert into public.notifications (user_id, type, titre, texte, lien)
    values (p_user, p_type, p_titre, left(p_texte, 300), p_lien);
  end if;
end;
$$;
revoke all on function public.notifier(uuid, text, text, text, text) from public, anon, authenticated;

-- 3. Nouvelle carte à vérifier → les administrateurs --------------------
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

  for v_admin in select id from public.profiles where role = 'admin' loop
    perform public.notifier(
      v_admin, 'carte_a_verifier',
      case when v_nb > 1 then v_nb || ' cartes à vérifier' else '1 carte à vérifier' end,
      'Un étudiant attend la validation de sa carte.',
      '/admin');
  end loop;
  return new;
end;
$$;

drop trigger if exists verifications_notifier on public.verifications;
create trigger verifications_notifier
  after insert or update on public.verifications
  for each row execute function public.notifier_carte_a_verifier();

-- 4. Carte trouvée → l'étudiant dont le nom est écrit dessus -------------
create or replace function public.notifier_carte_trouvee()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_nom text := lower(coalesce(new.nom_sur_carte, ''));
  v_user uuid;
begin
  if new.sens <> 'trouve' or new.statut <> 'en_cours'
     or new.categorie not in ('carte_etudiant', 'piece_identite') or v_nom = '' then
    return new;
  end if;

  for v_user in
    select p.id from public.profiles p
     where p.id <> new.auteur_id
       and p.statut <> 'bloque'
       and char_length(p.prenom) >= 2 and char_length(p.nom) >= 2
       and position(lower(p.prenom) in v_nom) > 0
       and position(lower(p.nom) in v_nom) > 0
     limit 5
  loop
    perform public.notifier(
      v_user, 'carte_trouvee',
      case when new.categorie = 'carte_etudiant' then 'Ta carte d''étudiant a peut-être été retrouvée !'
           else 'Ta pièce d''identité a peut-être été retrouvée !' end,
      'Une carte au nom de « ' || new.nom_sur_carte || ' » a été déclarée trouvée.',
      '/objets/' || new.id);
  end loop;
  return new;
end;
$$;

drop trigger if exists objets_notifier on public.objets;
create trigger objets_notifier
  after insert on public.objets
  for each row execute function public.notifier_carte_trouvee();

-- 5. Nouveau message → le destinataire ----------------------------------
create or replace function public.notifier_message()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  c public.conversations;
  v_dest uuid;
  v_exp text;
begin
  select * into c from public.conversations where id = new.conversation_id;
  if not found then return new; end if;

  v_dest := case when new.expediteur_id = c.demandeur_id then c.proprietaire_id else c.demandeur_id end;
  select prenom || ' ' || left(nom, 1) || '.' into v_exp from public.profiles where id = new.expediteur_id;

  perform public.notifier(
    v_dest, 'message',
    'Nouveau message de ' || coalesce(v_exp, 'un étudiant'),
    left(new.texte, 140),
    '/messages/' || new.conversation_id);
  return new;
end;
$$;

drop trigger if exists messages_notifier on public.messages;
create trigger messages_notifier
  after insert on public.messages
  for each row execute function public.notifier_message();

-- 6. Chaque nouvelle notification → le site envoie l'e-mail si besoin ----
-- L'adresse et le mot de passe sont lus dans le coffre-fort (Vault).
-- S'ils n'y sont pas encore, rien n'est envoyé et rien ne bloque.
create or replace function public.demander_email_notification()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'notif_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'notif_secret';
  if v_url is null or v_secret is null then
    return new;
  end if;
  perform net.http_post(
    url     := v_url,
    body    := jsonb_build_object('id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sunu-secret', v_secret),
    timeout_milliseconds := 5000);
  return new;
exception when others then
  return new;                         -- un souci d'envoi ne doit jamais bloquer un message
end;
$$;

drop trigger if exists notifications_email on public.notifications;
create trigger notifications_email
  after insert on public.notifications
  for each row execute function public.demander_email_notification();
