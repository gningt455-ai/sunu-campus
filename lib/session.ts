// Lit l'utilisateur connecté et son profil (côté serveur).
// - getClaims() vérifie le jeton de session localement : pas d'aller-retour vers Supabase.
// - cache() : un seul calcul par page, même si l'en-tête et la page l'appellent tous les deux.
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profil = {
  id: string;
  prenom: string;
  nom: string;
  faculte: string | null;
  niveau: string | null;
  statut: "en_attente" | "verifie" | "refuse" | "bloque";
  role: "etudiant" | "moderateur" | "admin" | "coud";
};

export const lireSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return { supabase, user: null, profil: null };

  const { data: profil } = await supabase
    .from("profiles")
    .select("id, prenom, nom, faculte, niveau, statut, role")
    .eq("id", id)
    .single<Profil>();

  return { supabase, user: { id }, profil };
});

// Admin et modérateurs : l'accès exige la double authentification (code de Google Authenticator).
// Sans code validé pendant cette connexion, on renvoie vers /securite.
export async function exigerDoubleAuth(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel !== "aal2") redirect("/securite");
}

// Un étudiant peut tout faire dès son inscription, sans attendre la vérification de sa carte.
// S'il envoie une fausse carte, l'admin la refuse : le compte passe en « refusé » et perd l'accès.
export function peutAgir(statut: Profil["statut"]): boolean {
  return statut === "verifie" || statut === "en_attente";
}
