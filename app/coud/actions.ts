"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Actions du bureau des communiqués (la base vérifie le rôle COUD ou admin et la double authentification)

export async function supprimerCommunique(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("communiques").select("image").eq("id", id).maybeSingle();
  const { error } = await supabase.from("communiques").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (data?.image && !data.image.startsWith("https://")) await supabase.storage.from("photos").remove([data.image]);
  revalidatePath("/coud");
  revalidatePath("/coud/gestion");
}

export async function basculerEpingle(id: string, epingle: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("communiques").update({ epingle }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/coud");
  revalidatePath("/coud/gestion");
}

export async function enregistrerInfos(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("definir_parametre", { p_cle: "infos_coud", p_valeur: String(formData.get("infos") ?? "") });
  if (error) throw new Error(error.message);
  revalidatePath("/coud");
  revalidatePath("/coud/gestion");
}
