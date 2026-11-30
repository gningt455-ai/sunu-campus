"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Nommer ou retirer un modérateur (la fonction SQL vérifie que l'appelant est l'administrateur)
export async function definirModerateur(userId: string, moderateur: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("definir_moderateur", { p_user_id: userId, p_moderateur: moderateur });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/moderateurs");
}
