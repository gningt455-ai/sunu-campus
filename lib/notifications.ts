import type { SupabaseClient } from "@supabase/supabase-js";

// Ouvrir la page d'une notification la marque comme lue (la sécurité RLS limite aux notifications de l'étudiant)
export async function marquerLues(supabase: SupabaseClient, lien: string) {
  await supabase.from("notifications").update({ lu: true }).eq("lien", lien).eq("lu", false);
}
