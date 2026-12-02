import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EnTete from "@/components/EnTete";
import EnTeteVisiteur from "@/components/EnTeteVisiteur";
import { CATEGORIES_COUD, type Communique } from "@/lib/coud";
import { estUuid, ilYa } from "@/lib/format";
import { marquerLues } from "@/lib/notifications";
import { urlPhoto } from "@/lib/photos";
import { lireSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Communiqué du COUD" };

export default async function PageCommunique({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const { supabase, user } = await lireSession();

  // La sécurité RLS ne renvoie le communiqué que si l'espace est actif (ou pour l'admin et le COUD)
  const { data } = await supabase
    .from("communiques")
    .select("id, titre, texte, categorie, image, epingle, vues, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const c = data as Communique;

  if (user) {
    // Statistiques (un étudiant compte une fois) et notification marquée comme lue
    await Promise.all([supabase.rpc("enregistrer_vue_communique", { p_id: id }), marquerLues(supabase, `/coud/${id}`)]);
  }
  const cat = CATEGORIES_COUD[c.categorie];

  return (
    <>
      {user ? <EnTete actif="coud" /> : <EnTeteVisiteur />}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
        <Link href="/coud" className="text-sm font-semibold text-vert">
          ← Espace COUD
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
          <span className="rounded-full bg-[#1d5fa5] px-2.5 py-0.5 text-white">✓ COUD officiel</span>
          <span className={`rounded-full px-2 py-0.5 ${cat.badge}`}>{cat.nom}</span>
          {c.epingle && <span className="text-[#a32d2d]">📌 Épinglé</span>}
        </div>
        <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{c.titre}</h1>
        <p className="text-[13px] text-gris">
          Publié {ilYa(c.created_at)} · vu par {c.vues} étudiant{c.vues > 1 ? "s" : ""}
        </p>
        {c.image && (
          <a href={urlPhoto(c.image)} target="_blank" rel="noreferrer" className="overflow-hidden rounded-2xl border border-[#e1e5e2] bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urlPhoto(c.image)} alt={`Affiche : ${c.titre}`} className="w-full object-contain" />
          </a>
        )}
        <div className="whitespace-pre-line rounded-2xl border border-[#e1e5e2] bg-white p-5 text-[16px] leading-relaxed">{c.texte}</div>
      </main>
    </>
  );
}
