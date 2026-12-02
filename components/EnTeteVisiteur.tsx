import Link from "next/link";
import Logo from "@/components/Logo";

// En-tête simple pour les visiteurs sans compte (pages publiques)
export default function EnTeteVisiteur() {
  return (
    <header className="sticky top-0 z-10 w-full border-b border-[#e1e5e2] bg-fond/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="Accueil Sunu Campus">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/connexion" className="rounded-lg px-3 py-2 text-sm font-semibold text-gris hover:text-encre">
            Se connecter
          </Link>
          <Link href="/inscription" className="rounded-full bg-jaune px-4 py-2 text-sm font-extrabold text-encre">
            S&apos;inscrire
          </Link>
        </div>
      </div>
    </header>
  );
}
