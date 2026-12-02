"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alerte, Bouton, Champ } from "@/components/Champ";
import { CATEGORIES_COUD, type CategorieCoud } from "@/lib/coud";
import { compresserImage } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";

// Formulaire du bureau des communiqués du COUD
export default function FormulaireCommunique({ userId }: { userId: string }) {
  const router = useRouter();
  const [categorie, setCategorie] = useState<CategorieCoud>("autre");
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  async function publier(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    const f = new FormData(e.currentTarget);
    const titre = String(f.get("titre") ?? "").trim();
    const texte = String(f.get("texte") ?? "").trim();
    const fichier = f.get("image");
    if (titre.length < 3) return setErreur("Le titre doit contenir au moins 3 caractères.");
    if (texte.length < 3) return setErreur("Écris le texte du communiqué.");

    setChargement(true);
    const supabase = createClient();
    let image: string | null = null;
    if (fichier instanceof File && fichier.size > 0) {
      if (!fichier.type.startsWith("image/")) {
        setChargement(false);
        return setErreur("L'affiche doit être une photo (JPEG, PNG…). Pour un PDF, fais une capture d'écran.");
      }
      // Affiche lisible : 1600 pixels, bonne qualité
      const blob = await compresserImage(fichier, 1600, 0.85);
      const chemin = `${userId}/coud-${Date.now()}.jpg`;
      const { error } = await supabase.storage.from("photos").upload(chemin, blob, { contentType: "image/jpeg" });
      if (error) {
        setChargement(false);
        return setErreur("L'envoi de l'affiche a échoué. Réessaie.");
      }
      image = chemin;
    }

    const { data, error } = await supabase
      .from("communiques")
      .insert({ auteur_id: userId, titre, texte, categorie, image, epingle: f.get("epingle") === "on", prevenir: f.get("prevenir") === "on" })
      .select("id")
      .single();
    if (error || !data) {
      setChargement(false);
      return setErreur("La publication a échoué. Vérifie que tu es bien connecté avec le code de ton téléphone.");
    }
    router.push(`/coud/${data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={publier} className="flex flex-col gap-4" noValidate>
      <Champ label="Titre du communiqué" name="titre" maxLength={150} placeholder="Coupure d'eau au pavillon F ce jeudi" />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Texte</span>
        <textarea name="texte" rows={7} maxLength={5000} className="rounded-xl border border-bord bg-white p-3 text-[15px]" />
      </label>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Catégorie</span>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CATEGORIES_COUD) as CategorieCoud[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategorie(c)}
              className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${categorie === c ? "bg-encre text-white" : "border border-[#d8dedb] bg-white"}`}
            >
              {CATEGORIES_COUD[c].nom}
            </button>
          ))}
        </div>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Affiche (facultatif)</span>
        <input type="file" name="image" accept="image/*" className="text-sm" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="epingle" /> Épingler en haut de l&apos;espace
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="prevenir" defaultChecked /> Prévenir tous les étudiants (notification)
      </label>
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      <Bouton type="submit" chargement={chargement}>
        Publier le communiqué
      </Bouton>
    </form>
  );
}
