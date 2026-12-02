import Link from "next/link";
import { CATEGORIES_COUD, type Communique } from "@/lib/coud";
import { urlPhoto } from "@/lib/photos";
import { ilYa } from "@/lib/format";

// Un communiqué dans la liste de l'espace COUD
export default function CarteCommunique({ c }: { c: Communique }) {
  const cat = CATEGORIES_COUD[c.categorie];
  const urgent = c.categorie === "urgence";
  return (
    <Link
      href={`/coud/${c.id}`}
      className={`flex flex-col overflow-hidden rounded-2xl border ${urgent ? "border-[#f09595] bg-[#fcebeb]" : "border-[#e1e5e2] bg-white"} hover:border-vert`}
    >
      {c.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={urlPhoto(c.image)} alt="" loading="lazy" className="max-h-56 w-full object-cover" />
      )}
      <div className="flex flex-col gap-1.5 p-4">
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
          {c.epingle && <span className="text-[#a32d2d]">📌 Épinglé</span>}
          <span className={`rounded-full px-2 py-0.5 ${cat.badge}`}>{cat.nom}</span>
        </div>
        <h2 className={`text-[17px] font-extrabold leading-snug ${urgent ? "text-[#501313]" : ""}`}>{c.titre}</h2>
        <p className={`line-clamp-4 whitespace-pre-line text-sm ${urgent ? "text-[#791f1f]" : "text-gris"}`}>{c.texte}</p>
        <p className="text-[12px] text-gris">
          {ilYa(c.created_at)} · vu par {c.vues} étudiant{c.vues > 1 ? "s" : ""}
        </p>
      </div>
    </Link>
  );
}
