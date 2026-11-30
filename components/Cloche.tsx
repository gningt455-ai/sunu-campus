"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ilYa } from "@/lib/format";

// Cloche des notifications : pastille rouge + liste des dernières notifications.
// Pas de connexion « temps réel » : le nombre est simplement relu toutes les minutes.

type Notif = { id: string; type: string; titre: string; texte: string | null; lien: string; lu: boolean; created_at: string };

const ICONE: Record<string, string> = { carte_a_verifier: "🪪", carte_trouvee: "🎉", message: "💬" };

export default function Cloche({ initial }: { initial: number }) {
  const router = useRouter();
  const [nonLues, setNonLues] = useState(initial);
  const [ouvert, setOuvert] = useState(false);
  const [liste, setListe] = useState<Notif[] | null>(null);
  const boite = useRef<HTMLDivElement>(null);

  // Relecture du nombre toutes les 60 secondes, seulement quand l'onglet est visible
  useEffect(() => {
    const supabase = createClient();
    const compter = async () => {
      if (document.visibilityState !== "visible") return;
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("lu", false);
      setNonLues(count ?? 0);
    };
    const minuterie = setInterval(compter, 60_000);
    document.addEventListener("visibilitychange", compter);
    return () => {
      clearInterval(minuterie);
      document.removeEventListener("visibilitychange", compter);
    };
  }, []);

  // Fermer en touchant ailleurs
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent) => {
      if (boite.current && !boite.current.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [ouvert]);

  async function ouvrir() {
    const suivant = !ouvert;
    setOuvert(suivant);
    if (suivant) {
      const { data } = await createClient()
        .from("notifications")
        .select("id, type, titre, texte, lien, lu, created_at")
        .order("created_at", { ascending: false })
        .limit(15);
      setListe((data ?? []) as Notif[]);
    }
  }

  async function aller(n: Notif) {
    setOuvert(false);
    if (!n.lu) {
      await createClient().from("notifications").update({ lu: true }).eq("id", n.id);
      setNonLues((x) => Math.max(0, x - 1));
    }
    router.push(n.lien);
  }

  async function toutLire() {
    await createClient().from("notifications").update({ lu: true }).eq("lu", false);
    setNonLues(0);
    setListe((l) => l?.map((n) => ({ ...n, lu: true })) ?? null);
  }

  return (
    <div className="relative" ref={boite}>
      <button
        type="button"
        onClick={ouvrir}
        aria-label={nonLues > 0 ? `Notifications, ${nonLues} non lues` : "Notifications"}
        aria-expanded={ouvert}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-encre hover:bg-[#e8ece9]"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {nonLues > 0 && (
          <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rouge px-1 text-[10px] font-bold leading-none text-white">
            {nonLues > 9 ? "9+" : nonLues}
          </span>
        )}
      </button>

      {ouvert && (
        <div className="fixed inset-x-3 top-16 z-30 max-h-[70vh] overflow-y-auto rounded-2xl border border-[#e1e5e2] bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between border-b border-[#e1e5e2] px-4 py-3">
            <span className="font-bold">Notifications</span>
            {nonLues > 0 && (
              <button type="button" onClick={toutLire} className="text-[13px] font-semibold text-vert">
                Tout marquer comme lu
              </button>
            )}
          </div>
          {liste === null ? (
            <p className="px-4 py-6 text-center text-sm text-gris">Chargement…</p>
          ) : liste.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gris">Aucune notification pour l&apos;instant.</p>
          ) : (
            <ul>
              {liste.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => aller(n)}
                    className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-fond ${n.lu ? "" : "bg-vert-clair/50"}`}
                  >
                    <span className="text-xl" aria-hidden="true">{ICONE[n.type] ?? "🔔"}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[14px] ${n.lu ? "font-medium" : "font-bold"}`}>{n.titre}</span>
                      {n.texte && <span className="block truncate text-[13px] text-gris">{n.texte}</span>}
                      <span className="mt-0.5 block text-[11px] text-gris">{ilYa(n.created_at)}</span>
                    </span>
                    {!n.lu && <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-vert" aria-label="Non lue" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
