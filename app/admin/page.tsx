import LectureCarte from "@/components/LectureCarte";
import Link from "next/link";
import { redirect } from "next/navigation";
import { exigerDoubleAuth, lireSession } from "@/lib/session";
import { marquerLues } from "@/lib/notifications";
import { effacerAnciennesPhotos, nettoyerPhotos, refuserCarte, validerCarte } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

type Demande = {
  user_id: string;
  numero_carte: string;
  photo_carte_path: string;
  created_at: string;
  updated_at: string;
  profiles: { prenom: string; nom: string; faculte: string | null; niveau: string | null; statut: string } | null;
};

function ilYa(date: string) {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  if (minutes < 1440) return `il y a ${Math.round(minutes / 60)} h`;
  return `il y a ${Math.round(minutes / 1440)} j`;
}

export default async function Admin() {
  const { supabase, user, profil } = await lireSession();
  if (!user || !profil) redirect("/connexion");
  const estAdmin = profil.role === "admin";
  if ((!estAdmin && profil.role !== "moderateur") || profil.statut !== "verifie") redirect("/");
  await exigerDoubleAuth(supabase);
  await marquerLues(supabase, "/admin");

  // Cartes pas encore traitées
  const { data } = await supabase
    .from("verifications")
    .select("user_id, numero_carte, photo_carte_path, created_at, updated_at, profiles!verifications_user_id_fkey(prenom, nom, faculte, niveau, statut)")
    .is("traite_le", null)
    .order("updated_at", { ascending: true });

  const demandes = (data ?? []) as unknown as Demande[];

  // Photos de cartes déjà traitées mais encore stockées (avant la suppression automatique)
  // (réservé à l'admin)
  const { data: aEffacer } = estAdmin ? await supabase.rpc("photos_cartes_a_effacer") : { data: [] };
  const nbPhotosAEffacer = ((aEffacer ?? []) as unknown[]).length;

  // Photos d'annonces vendues depuis plus de 14 jours et fichiers qui ne servent plus
  const { data: nbNettoyage } = estAdmin ? await supabase.rpc("nb_photos_a_nettoyer") : { data: 0 };
  const nbPhotosInutiles = typeof nbNettoyage === "number" ? nbNettoyage : 0;

  const { count: nbSignalements } = await supabase
    .from("signalements")
    .select("id", { count: "exact", head: true })
    .eq("statut", "en_attente");

  // Liens temporaires (10 min) vers les photos du bucket privé
  const liens = new Map<string, string>();
  if (demandes.length > 0) {
    const { data: signes } = await supabase.storage
      .from("cartes")
      .createSignedUrls(demandes.map((d) => d.photo_carte_path), 600);
    signes?.forEach((s) => s.path && s.signedUrl && liens.set(s.path, s.signedUrl));
  }

  return (
    <main className="flex flex-1 flex-col">
      <header className="bg-encre px-6 pb-6 pt-5 text-white">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          <Link href="/" className="text-sm font-semibold text-[#b8c4be] hover:text-white">
            ← Retour à l&apos;accueil
          </Link>
          <h1 className="text-2xl font-extrabold">{estAdmin ? "Espace administrateur" : "Espace modération"}</h1>
          <div className="flex flex-wrap gap-3">
            <div className="w-fit rounded-xl bg-white px-4 py-3 text-encre">
              <span className="block text-2xl font-extrabold">{demandes.length}</span>
              <span className="text-xs font-semibold">Cartes à vérifier</span>
            </div>
            <Link href="/admin/signalements" className="flex w-fit flex-col justify-center rounded-xl bg-white px-4 py-3 text-encre hover:bg-fond">
              <span className={`block text-2xl font-extrabold ${nbSignalements ? "text-rouge" : ""}`}>{nbSignalements ?? 0}</span>
              <span className="text-xs font-semibold">Signalements →</span>
            </Link>
            {estAdmin && (
            <>
            <Link href="/admin/coud" className="flex w-fit flex-col justify-center rounded-xl border border-[#3a4a43] bg-[#24332c] px-4 py-3 text-white hover:bg-[#2c3d35]">
              <span className="text-sm font-extrabold">Espace COUD →</span>
              <span className="text-xs text-[#b8c4be]">Ouvrir l&apos;espace, comptes du bureau</span>
            </Link>
            <Link href="/admin/moderateurs" className="flex w-fit flex-col justify-center rounded-xl border border-[#3a4a43] bg-[#24332c] px-4 py-3 text-white hover:bg-[#2c3d35]">
              <span className="text-sm font-extrabold">Modérateurs →</span>
              <span className="text-xs text-[#b8c4be]">Nommer des étudiants de confiance</span>
            </Link>
            <Link href="/admin/campus" className="flex w-fit flex-col justify-center rounded-xl border border-[#3a4a43] bg-[#24332c] px-4 py-3 text-white hover:bg-[#2c3d35]">
              <span className="text-sm font-extrabold">Découvrir le campus →</span>
              <span className="text-xs text-[#b8c4be]">Publier des histoires et des photos</span>
            </Link>
            <Link href="/admin/lieux" className="flex w-fit flex-col justify-center rounded-xl border border-[#3a4a43] bg-[#24332c] px-4 py-3 text-white hover:bg-[#2c3d35]">
              <span className="text-sm font-extrabold">Lieux du campus →</span>
              <span className="text-xs text-[#b8c4be]">Pavillons, places, restos…</span>
            </Link>
            </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-6">
        {nbPhotosAEffacer > 0 && (
          <form action={effacerAnciennesPhotos} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f3e0b0] bg-[#fdf1d6] p-4">
            <p className="text-sm">
              <b>{nbPhotosAEffacer} photo{nbPhotosAEffacer > 1 ? "s" : ""} de carte</b> déjà vérifiée{nbPhotosAEffacer > 1 ? "s" : ""} encore stockée{nbPhotosAEffacer > 1 ? "s" : ""}. Elles ne servent plus.
            </p>
            <button className="rounded-xl bg-encre px-4 py-2 text-sm font-bold text-white">Les effacer</button>
          </form>
        )}
        {nbPhotosInutiles > 0 && (
          <form action={nettoyerPhotos} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f3e0b0] bg-[#fdf1d6] p-4">
            <p className="text-sm">
              <b>{nbPhotosInutiles} photo{nbPhotosInutiles > 1 ? "s" : ""} inutile{nbPhotosInutiles > 1 ? "s" : ""}</b> (annonces vendues depuis plus de 14 jours, contenus supprimés). Les effacer libère de la place.
            </p>
            <button className="rounded-xl bg-encre px-4 py-2 text-sm font-bold text-white">Nettoyer</button>
          </form>
        )}
        {demandes.length === 0 && (
          <p className="rounded-2xl border border-[#e1e5e2] bg-white p-8 text-center text-gris">Toutes les cartes ont été traitées.</p>
        )}

        {demandes.map((d) => {
          const lien = liens.get(d.photo_carte_path);
          return (
            <article key={d.user_id} className="flex flex-col gap-4 rounded-2xl border border-[#e1e5e2] bg-white p-4 sm:flex-row">
              <a
                href={lien}
                target="_blank"
                rel="noreferrer"
                className="flex h-40 w-full flex-none items-center justify-center overflow-hidden rounded-xl bg-[#e6eef8] sm:w-64"
              >
                {lien ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={lien} alt={`Carte de ${d.profiles?.prenom ?? "l'étudiant"}`} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs text-[#183e70]">Photo indisponible</span>
                )}
              </a>

              <div className="flex flex-1 flex-col gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="text-lg font-bold">
                    {d.profiles?.prenom} {d.profiles?.nom}
                  </span>
                  <span className="text-sm text-gris">
                    {d.profiles?.faculte ?? "Faculté non indiquée"} {d.profiles?.niveau ? `· ${d.profiles.niveau}` : ""}
                  </span>
                  <span className="text-sm text-gris">N° de carte : {d.numero_carte}</span>
                  <span className="text-xs text-gris">Envoyée {ilYa(d.updated_at)}</span>
                </div>

                {lien && <LectureCarte url={lien} numero={d.numero_carte} prenom={d.profiles?.prenom ?? ""} nom={d.profiles?.nom ?? ""} />}

                <form className="flex flex-col gap-2">
                  <input type="hidden" name="user_id" value={d.user_id} />
                  <label className="flex flex-col gap-1 text-xs font-semibold text-gris">
                    Motif en cas de refus (facultatif)
                    <input
                      name="motif"
                      placeholder="Ex. photo floue, nom différent…"
                      className="h-10 rounded-lg border border-bord px-3 text-sm font-normal text-encre"
                    />
                  </label>
                  <div className="flex gap-2">
                    <button formAction={validerCarte} className="h-11 flex-1 rounded-lg bg-vert text-sm font-bold text-white hover:bg-vert-fonce">
                      Valider
                    </button>
                    <button formAction={refuserCarte} className="h-11 flex-1 rounded-lg border border-bord bg-white text-sm font-bold text-rouge">
                      Refuser
                    </button>
                  </div>
                </form>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
