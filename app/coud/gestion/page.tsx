import Link from "next/link";
import { redirect } from "next/navigation";
import EnTete from "@/components/EnTete";
import FormulaireCommunique from "@/components/FormulaireCommunique";
import { CATEGORIES_COUD, espaceCoudActif, infosCoud, type Communique } from "@/lib/coud";
import { ilYa } from "@/lib/format";
import { exigerDoubleAuth, lireSession } from "@/lib/session";
import { basculerEpingle, enregistrerInfos, supprimerCommunique } from "../actions";

export const dynamic = "force-dynamic";

// Bureau des communiqués du COUD (comptes COUD et administrateur)
export default async function GestionCoud() {
  const { supabase, user, profil } = await lireSession();
  if (!user || !profil) redirect("/connexion");
  if ((profil.role !== "coud" && profil.role !== "admin") || profil.statut !== "verifie") redirect("/");
  await exigerDoubleAuth(supabase);

  const [{ data }, infos, actif] = await Promise.all([
    supabase
      .from("communiques")
      .select("id, titre, texte, categorie, image, epingle, vues, created_at")
      .order("created_at", { ascending: false })
      .limit(30),
    infosCoud(supabase),
    espaceCoudActif(supabase),
  ]);
  const communiques = (data ?? []) as Communique[];
  const total = communiques.reduce((s, c) => s + c.vues, 0);

  return (
    <>
      <EnTete actif="coud" peutPublier={false} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        <div className="flex flex-col gap-1">
          <Link href="/coud" className="text-sm font-semibold text-vert">
            ← Voir l&apos;espace COUD
          </Link>
          <h1 className="text-2xl font-extrabold">Bureau des communiqués</h1>
          <p className="text-sm text-gris">
            {actif ? "L'espace est ouvert : les communiqués sont visibles par tout le monde." : "L'espace est encore caché aux étudiants (aperçu)."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white p-4">
            <span className="block text-2xl font-extrabold">{communiques.length}</span>
            <span className="text-xs font-semibold text-gris">Communiqués récents</span>
          </div>
          <div className="rounded-xl bg-white p-4">
            <span className="block text-2xl font-extrabold">{total}</span>
            <span className="text-xs font-semibold text-gris">Lectures par des étudiants</span>
          </div>
        </div>

        <section className="rounded-2xl border border-[#e1e5e2] bg-white p-5">
          <h2 className="mb-4 text-lg font-extrabold">Nouveau communiqué</h2>
          <FormulaireCommunique userId={user.id} />
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-extrabold">Communiqués publiés</h2>
          {communiques.length === 0 && <p className="text-sm text-gris">Aucun communiqué pour l&apos;instant.</p>}
          {communiques.map((c) => (
            <article key={c.id} className="flex flex-col gap-2 rounded-2xl border border-[#e1e5e2] bg-white p-4">
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
                <span className={`rounded-full px-2 py-0.5 ${CATEGORIES_COUD[c.categorie].badge}`}>{CATEGORIES_COUD[c.categorie].nom}</span>
                {c.epingle && <span className="text-[#a32d2d]">📌 Épinglé</span>}
                <span className="font-normal text-gris">
                  {ilYa(c.created_at)} · vu par {c.vues}
                </span>
              </div>
              <Link href={`/coud/${c.id}`} className="font-bold">
                {c.titre}
              </Link>
              <div className="flex gap-2">
                <form action={basculerEpingle.bind(null, c.id, !c.epingle)}>
                  <button className="rounded-lg border border-[#d8dedb] px-3 py-1.5 text-sm font-semibold">{c.epingle ? "Désépingler" : "Épingler"}</button>
                </form>
                <form action={supprimerCommunique.bind(null, c.id)}>
                  <button className="rounded-lg border border-rouge px-3 py-1.5 text-sm font-semibold text-rouge">Supprimer</button>
                </form>
              </div>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-[#e1e5e2] bg-white p-5">
          <h2 className="mb-1 text-lg font-extrabold">Infos pratiques</h2>
          <p className="mb-3 text-sm text-gris">Horaires des restaurants, service médical, numéros utiles… Affichées en bas de l&apos;espace COUD.</p>
          <form action={enregistrerInfos} className="flex flex-col gap-3">
            <textarea
              name="infos"
              rows={8}
              maxLength={5000}
              defaultValue={infos}
              placeholder={"Restaurant central : 12 h - 14 h et 19 h - 21 h\nService médical : bâtiment …, ouvert de 8 h à 17 h"}
              className="rounded-xl border border-bord bg-white p-3 text-[15px]"
            />
            <button className="h-12 rounded-xl bg-encre font-bold text-white">Enregistrer les infos</button>
          </form>
        </section>
      </main>
    </>
  );
}
