import Link from "next/link";
import { redirect } from "next/navigation";
import { exigerDoubleAuth, lireSession } from "@/lib/session";
import { definirModerateur } from "./actions";

export const dynamic = "force-dynamic";

type Etudiant = { id: string; prenom: string; nom: string; faculte: string | null; niveau: string | null };

export default async function AdminModerateurs({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { supabase, user, profil } = await lireSession();
  if (!user || !profil) redirect("/connexion");
  if (profil.role !== "admin" || profil.statut !== "verifie") redirect("/");
  await exigerDoubleAuth(supabase);

  const { q } = await searchParams;
  const recherche = (q ?? "").trim().replace(/[%_,()]/g, " ").trim().slice(0, 40);

  const { data: mods } = await supabase
    .from("profiles")
    .select("id, prenom, nom, faculte, niveau")
    .eq("role", "moderateur")
    .order("prenom");
  const moderateurs = (mods ?? []) as Etudiant[];

  let resultats: Etudiant[] = [];
  if (recherche.length >= 2) {
    const mots = recherche.split(/\s+/).filter(Boolean);
    let requete = supabase
      .from("profiles")
      .select("id, prenom, nom, faculte, niveau")
      .eq("role", "etudiant")
      .eq("statut", "verifie");
    for (const mot of mots) requete = requete.or(`prenom.ilike.%${mot}%,nom.ilike.%${mot}%`);
    const { data } = await requete.order("prenom").limit(20);
    resultats = (data ?? []) as Etudiant[];
  }

  const ligne = (e: Etudiant) => (
    <div>
      <p className="font-bold">
        {e.prenom} {e.nom}
      </p>
      <p className="text-[13px] text-gris">{[e.faculte, e.niveau].filter(Boolean).join(" · ") || "—"}</p>
    </div>
  );

  return (
    <main className="flex flex-1 flex-col">
      <header className="bg-encre px-6 pb-6 pt-5 text-white">
        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          <Link href="/admin" className="text-sm font-semibold text-[#b8c4be] hover:text-white">
            ← Espace administrateur
          </Link>
          <h1 className="text-2xl font-extrabold">Modérateurs ({moderateurs.length})</h1>
          <p className="text-sm text-[#b8c4be]">
            Un modérateur valide les cartes et traite les signalements. Il ne voit pas l&apos;auteur des messages anonymes, ne peut pas bloquer de compte
            et n&apos;a pas accès aux lieux, à Campus ni à cette page.
          </p>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-6">
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-extrabold">Modérateurs actuels</h2>
          {moderateurs.length === 0 && (
            <p className="rounded-2xl border border-[#e1e5e2] bg-white p-6 text-center text-gris">Aucun modérateur pour l&apos;instant.</p>
          )}
          {moderateurs.map((m) => (
            <article key={m.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#e1e5e2] bg-white p-4">
              {ligne(m)}
              <form action={definirModerateur.bind(null, m.id, false)}>
                <button className="rounded-lg border border-rouge px-3 py-2 text-sm font-bold text-rouge">Retirer</button>
              </form>
            </article>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-extrabold">Nommer un modérateur</h2>
          <form className="flex gap-2">
            <input
              name="q"
              defaultValue={recherche}
              placeholder="Prénom ou nom de l'étudiant"
              className="h-12 flex-1 rounded-xl border border-bord bg-white px-4 text-[15px]"
            />
            <button className="h-12 rounded-xl bg-encre px-5 font-bold text-white">Chercher</button>
          </form>
          {recherche.length >= 2 && resultats.length === 0 && (
            <p className="text-sm text-gris">Aucun étudiant vérifié ne correspond à « {recherche} ».</p>
          )}
          {resultats.map((e) => (
            <article key={e.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#e1e5e2] bg-white p-4">
              {ligne(e)}
              <form action={definirModerateur.bind(null, e.id, true)}>
                <button className="rounded-lg bg-vert px-3 py-2 text-sm font-bold text-white">Nommer</button>
              </form>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
