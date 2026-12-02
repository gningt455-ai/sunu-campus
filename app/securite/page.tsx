import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
import DoubleAuth from "@/components/DoubleAuth";
import { lireSession } from "@/lib/session";
import { deconnexion } from "@/app/actions";

export const dynamic = "force-dynamic";

// Double authentification (obligatoire pour l'administrateur et les modérateurs)
export default async function Securite() {
  const { user, profil } = await lireSession();
  if (!user || !profil) redirect("/connexion");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-10">
      <Logo />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[26px] font-extrabold tracking-tight">Double authentification</h1>
        <p className="text-sm text-gris">
          Pour protéger l&apos;espace {profil.role === "moderateur" ? "modération" : profil.role === "coud" ? "COUD" : "administrateur"}, un code de ton téléphone est demandé en plus du
          mot de passe.
        </p>
      </div>
      <DoubleAuth />
      <form action={deconnexion}>
        <button type="submit" className="w-full py-3 text-sm font-semibold text-gris hover:text-encre">
          Se déconnecter
        </button>
      </form>
    </main>
  );
}
