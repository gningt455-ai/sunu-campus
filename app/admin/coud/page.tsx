import Link from "next/link";
import { redirect } from "next/navigation";
import { espaceCoudActif } from "@/lib/coud";
import { exigerDoubleAuth, lireSession } from "@/lib/session";
import { activerEspaceCoud, definirCompteCoud } from "./actions";

export const dynamic = "force-dynamic";

type CompteCoud = { id: string; email: string; prenom: string; nom: string };

// Administration de l'espace COUD : interrupteur et comptes du bureau des communiqués
export default async function AdminCoud({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { supabase, user, profil } = await lireSession();
  if (!user || !profil) redirect("/connexion");
  if (profil.role !== "admin" || profil.statut !== "verifie") redirect("/");
  await exigerDoubleAuth(supabase);

  const { erreur } = await searchParams;
  const [actif, { data }] = await Promise.all([espaceCoudActif(supabase), supabase.rpc("comptes_coud")]);
  const comptes = (data ?? []) as CompteCoud[];

  return (
    <main className="flex flex-1 flex-col">
      <header className="bg-encre px-6 pb-6 pt-5 text-white">
        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          <Link href="/admin" className="text-sm font-semibold text-[#b8c4be] hover:text-white">
            ← Espace administrateur
          </Link>
          <h1 className="text-2xl font-extrabold">Espace COUD</h1>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-6">
        <section className={`flex flex-col gap-3 rounded-2xl border p-5 ${actif ? "border-[#97c459] bg-[#eaf3de]" : "border-[#f3e0b0] bg-[#fdf1d6]"}`}>
          <h2 className="text-lg font-extrabold">{actif ? "✓ L'espace COUD est ouvert" : "L'espace COUD est caché"}</h2>
          <p className="text-sm">
            {actif
              ? "Tout le monde voit les communiqués. Dans la barre du bas, l'onglet « COUD » remplace « Campus » (les histoires restent sur l'Accueil)."
              : "Seuls toi et les comptes COUD le voient, pour préparer et faire une démonstration. Ouvre-le quand le COUD a donné son accord."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/coud" className="rounded-xl border border-encre px-4 py-2 text-sm font-bold">
              Voir l&apos;espace
            </Link>
            <form action={activerEspaceCoud.bind(null, !actif)}>
              <button className={`rounded-xl px-4 py-2 text-sm font-bold text-white ${actif ? "bg-rouge" : "bg-vert"}`}>
                {actif ? "Cacher l'espace COUD" : "Ouvrir l'espace COUD"}
              </button>
            </form>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-[#e1e5e2] bg-white p-5">
          <h2 className="text-lg font-extrabold">Comptes du bureau des communiqués</h2>
          <ol className="list-decimal pl-5 text-sm text-gris">
            <li>Dans Supabase : Authentication → Users → Add user → Create new user, avec l&apos;e-mail de l&apos;agent (coche « Auto Confirm User »).</li>
            <li>Ici, tape cet e-mail et clique sur « Donner le rôle COUD ».</li>
            <li>L&apos;agent choisit son mot de passe avec « Mot de passe oublié », puis active la double authentification à sa première connexion.</li>
          </ol>
          {erreur && <p className="rounded-xl bg-[#fcebeb] px-4 py-3 text-sm text-[#a32d2d]">{erreur}</p>}
          <form action={definirCompteCoud.bind(null, true)} className="flex gap-2">
            <input name="email" type="email" required placeholder="agent@exemple.com" className="h-12 flex-1 rounded-xl border border-bord bg-white px-4 text-[15px]" />
            <button className="h-12 rounded-xl bg-vert px-4 text-sm font-bold text-white">Donner le rôle COUD</button>
          </form>
          {comptes.length === 0 && <p className="text-sm text-gris">Aucun compte COUD pour l&apos;instant.</p>}
          {comptes.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#e1e5e2] p-3">
              <span className="text-sm font-semibold">{c.email}</span>
              <form action={definirCompteCoud.bind(null, false)}>
                <input type="hidden" name="email" value={c.email} />
                <button className="rounded-lg border border-rouge px-3 py-1.5 text-sm font-bold text-rouge">Retirer</button>
              </form>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
