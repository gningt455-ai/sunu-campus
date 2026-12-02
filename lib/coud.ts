// Espace COUD : catégories des communiqués et interrupteur d'activation
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export const CATEGORIES_COUD = {
  urgence: { nom: "Urgent", badge: "bg-[#fcebeb] text-[#a32d2d]" },
  restauration: { nom: "Restauration", badge: "bg-[#faece7] text-[#712b13]" },
  hebergement: { nom: "Hébergement", badge: "bg-[#eaf3de] text-[#27500a]" },
  sante: { nom: "Santé", badge: "bg-[#e6f1fb] text-[#0c447c]" },
  sport_culture: { nom: "Sport et culture", badge: "bg-[#eeedfe] text-[#3c3489]" },
  autre: { nom: "Autre", badge: "bg-[#f1efe8] text-[#444441]" },
} as const;

export type CategorieCoud = keyof typeof CATEGORIES_COUD;

export type Communique = {
  id: string;
  titre: string;
  texte: string;
  categorie: CategorieCoud;
  image: string | null;
  epingle: boolean;
  vues: number;
  created_at: string;
};

// L'espace est-il ouvert aux étudiants ? (réglage de l'administrateur)
export async function espaceCoudActif(supabase: Client): Promise<boolean> {
  const { data } = await supabase.from("parametres").select("valeur").eq("cle", "espace_coud_actif").maybeSingle();
  return data?.valeur === "oui";
}

export async function infosCoud(supabase: Client): Promise<string> {
  const { data } = await supabase.from("parametres").select("valeur").eq("cle", "infos_coud").maybeSingle();
  return data?.valeur ?? "";
}
