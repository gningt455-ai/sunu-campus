"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Supprime du stockage toutes les photos de carte de ces étudiants (dossier « <id>/ » du bucket privé),
// puis note dans la base qu'elles ont été effacées. On ne garde que le numéro et la décision.
async function effacerPhotos(supabase: SupabaseClient, userIds: string[]) {
  const effaces: string[] = [];
  for (const id of userIds) {
    const { data: fichiers, error } = await supabase.storage.from("cartes").list(id, { limit: 100 });
    if (error) continue;
    const chemins = (fichiers ?? []).map((f) => `${id}/${f.name}`);
    if (chemins.length > 0) {
      const { error: erreur } = await supabase.storage.from("cartes").remove(chemins);
      if (erreur) continue;
    }
    effaces.push(id);
  }
  if (effaces.length > 0) {
    await supabase.rpc("oublier_photos_cartes", { p_user_ids: effaces });
  }
  return effaces.length;
}

// Valider ou refuser une carte (la fonction SQL vérifie elle-même que l'appelant est admin)
async function traiter(formData: FormData, accepte: boolean) {
  const userId = String(formData.get("user_id") ?? "");
  const motif = String(formData.get("motif") ?? "").trim() || "Photo illisible ou informations incorrectes.";

  const supabase = await createClient();
  const { error } = await supabase.rpc("traiter_verification", {
    p_user_id: userId,
    p_accepte: accepte,
    p_motif: accepte ? null : motif,
  });
  if (error) throw new Error(error.message);

  // La décision est prise : la photo de la carte n'est plus nécessaire
  await effacerPhotos(supabase, [userId]);

  revalidatePath("/admin");
}

export async function validerCarte(formData: FormData) {
  await traiter(formData, true);
}

export async function refuserCarte(formData: FormData) {
  await traiter(formData, false);
}

// Nettoyage des photos des cartes traitées avant cette mise à jour
export async function effacerAnciennesPhotos() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("photos_cartes_a_effacer");
  if (error) throw new Error(error.message);
  const ids = ((data ?? []) as { user_id: string }[]).map((l) => l.user_id);
  for (let i = 0; i < ids.length; i += 50) {
    await effacerPhotos(supabase, ids.slice(i, i + 50));
  }
  revalidatePath("/admin");
}

// Nettoyage des photos inutiles : annonces vendues depuis plus de 14 jours + fichiers orphelins
export async function nettoyerPhotos() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("preparer_nettoyage_photos");
  if (error) throw new Error(error.message);
  const chemins = ((data ?? []) as { chemin: string }[]).map((l) => l.chemin);
  for (let i = 0; i < chemins.length; i += 100) {
    await supabase.storage.from("photos").remove(chemins.slice(i, i + 100));
  }
  revalidatePath("/admin");
}
