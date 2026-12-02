import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EnTete from "@/components/EnTete";
import EnTeteVisiteur from "@/components/EnTeteVisiteur";
import CarteCommunique from "@/components/CarteCommunique";
import { CATEGORIES_COUD, espaceCoudActif, infosCoud, type CategorieCoud, type Communique } from "@/lib/coud";
import { lireSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Espace COUD",
  description: "Communiqués officiels du Centre des Œuvres Universitaires de Dakar : restauration, hébergement, santé, urgences.",
};

// Espace COUD : visible par tout le monde une fois activé par l'administrateur
export default async function EspaceCoud({ searchParams }: { searchParams: Promise<{ categorie?: string }> }) {
  const { supabase, user, profil } = await lireSession();
  const gestionnaire = profil?.role === "admin" || profil?.role === "coud";
  const actif = await espaceCoudActif(supabase);
  if (!actif && !gestionnaire) notFound();

  const { categorie } = await searchParams;
  const filtre = categorie && categorie in CATEGORIES_COUD ? (categorie as CategorieCoud) : null;

  let requete = supabase
    .from("communiques")
    .select("id, titre, texte, categorie, image, epingle, vues, created_at")
    .order("epingle", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);
  if (filtre) requete = requete.eq("categorie", filtre);
  const [{ data }, infos] = await Promise.all([requete, infosCoud(supabase)]);
  const communiques = (data ?? []) as Communique[];

  const puce = (href: string, nom: string, choisi: boolean) => (
    <Link
      key={href}
      href={href}
      className={`flex-none rounded-full px-3 py-1.5 text-[13px] font-semibold ${choisi ? "bg-encre text-white" : "border border-[#d8dedb] bg-white text-encre"}`}
    >
      {nom}
    </Link>
  );

  return (
    <>
      {user ? <EnTete actif="coud" /> : <EnTeteVisiteur />}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6">
        {!actif && (
          <p className="rounded-xl border border-[#f3e0b0] bg-[#fdf1d6] px-4 py-3 text-sm">
            <b>Aperçu :</b> l&apos;espace COUD est encore caché aux étudiants. Active-le dans l&apos;administration quand le COUD a donné son accord.
          </p>
        )}

        <div className="flex flex-col gap-2 rounded-2xl bg-vert p-5 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold">Espace COUD</h1>
            <span className="rounded-full bg-[#1d5fa5] px-2.5 py-0.5 text-[12px] font-bold">✓ Officiel</span>
          </div>
          <p className="text-sm text-[#cfe3da]">Les communiqués du Centre des Œuvres Universitaires de Dakar, publiés par son bureau des communiqués.</p>
          {gestionnaire && (
            <Link href="/coud/gestion" className="mt-1 w-fit rounded-xl bg-jaune px-4 py-2 text-sm font-extrabold text-encre">
              Publier un communiqué
            </Link>
          )}
        </div>

        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Catégories">
          {puce("/coud", "Tout", !filtre)}
          {(Object.keys(CATEGORIES_COUD) as CategorieCoud[]).map((c) => puce(`/coud?categorie=${c}`, CATEGORIES_COUD[c].nom, filtre === c))}
        </nav>

        {communiques.length === 0 ? (
          <p className="rounded-2xl border border-[#e1e5e2] bg-white p-8 text-center text-gris">Aucun communiqué pour l&apos;instant.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {communiques.map((c) => (
              <CarteCommunique key={c.id} c={c} />
            ))}
          </div>
        )}

        {infos.trim() && (
          <section className="rounded-2xl border border-[#e1e5e2] bg-white p-5">
            <h2 className="mb-2 text-lg font-extrabold">Infos pratiques</h2>
            <div className="flex flex-col gap-2 whitespace-pre-line text-[15px] leading-relaxed">{infos}</div>
          </section>
        )}
      </main>
    </>
  );
}
