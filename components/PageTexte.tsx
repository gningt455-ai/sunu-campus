import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import { MISE_A_JOUR_TEXTES } from "@/lib/site";

// Mise en page des textes (charte, confidentialité) : lisible sur téléphone
export default function PageTexte({ titre, intro, children }: { titre: string; intro: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-8">
      <Link href="/" aria-label="Accueil Sunu Campus">
        <Logo />
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">{titre}</h1>
        <p className="text-[13px] text-gris">Mise à jour : {MISE_A_JOUR_TEXTES}</p>
        <div className="text-[15px] leading-relaxed">{intro}</div>
      </div>
      <div className="flex flex-col gap-7 text-[15px] leading-relaxed [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-extrabold [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
      <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-bord pt-5 text-sm font-semibold text-vert">
        <Link href="/charte">Charte d&apos;utilisation</Link>
        <Link href="/confidentialite">Confidentialité</Link>
        <Link href="/">Accueil</Link>
      </nav>
    </main>
  );
}
