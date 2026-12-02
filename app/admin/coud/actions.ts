"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Ouvrir ou cacher l'espace COUD (admin seulement, vérifié par la base)
export async function activerEspaceCoud(actif: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("definir_parametre", { p_cle: "espace_coud_actif", p_valeur: actif ? "oui" : "non" });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

// Donner ou retirer le rôle COUD à un compte, par son adresse e-mail
export async function definirCompteCoud(actif: boolean, formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "").trim();
  const { error } = await supabase.rpc("definir_compte_coud", { p_email: email, p_actif: actif });
  revalidatePath("/admin/coud");
  if (error) redirect(`/admin/coud?erreur=${encodeURIComponent(error.message)}`);
  redirect("/admin/coud");
}
