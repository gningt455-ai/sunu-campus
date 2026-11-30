"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alerte, Bouton, Champ } from "@/components/Champ";
import { createClient } from "@/lib/supabase/client";

type Etat =
  | { etape: "chargement" }
  | { etape: "active" } // code déjà validé pendant cette connexion
  | { etape: "code"; factorId: string } // téléphone déjà enregistré : il faut le code
  | { etape: "activer" } // rien d'enregistré
  | { etape: "scanner"; factorId: string; qr: string; secret: string };

export default function DoubleAuth() {
  const router = useRouter();
  const [etat, setEtat] = useState<Etat>({ etape: "chargement" });
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const [{ data: niveau }, { data: facteurs }] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);
      const verifie = facteurs?.totp?.[0];
      if (niveau?.currentLevel === "aal2") setEtat({ etape: "active" });
      else if (verifie) setEtat({ etape: "code", factorId: verifie.id });
      else setEtat({ etape: "activer" });
    })();
  }, []);

  async function activer() {
    setErreur(null);
    setChargement(true);
    const supabase = createClient();
    // Supprime un essai précédent jamais terminé
    const { data: facteurs } = await supabase.auth.mfa.listFactors();
    for (const f of facteurs?.all ?? []) {
      if (f.factor_type === "totp" && f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Sunu Campus ${Date.now()}`, issuer: "Sunu Campus" });
    setChargement(false);
    if (error || !data) return setErreur("Impossible de démarrer l'activation. Réessaie dans un instant.");
    setEtat({ etape: "scanner", factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function verifier(e: FormEvent<HTMLFormElement>, factorId: string) {
    e.preventDefault();
    setErreur(null);
    const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) return setErreur("Le code contient 6 chiffres.");
    setChargement(true);
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      setChargement(false);
      return setErreur("Code incorrect ou expiré. Tape le code affiché maintenant dans Google Authenticator.");
    }
    router.push("/admin");
    router.refresh();
  }

  const champCode = (factorId: string, bouton: string) => (
    <form onSubmit={(e) => verifier(e, factorId)} className="flex flex-col gap-4" noValidate>
      <Champ label="Code à 6 chiffres" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="123456" autoFocus />
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      <Bouton type="submit" chargement={chargement}>
        {bouton}
      </Bouton>
    </form>
  );

  if (etat.etape === "chargement") return <p className="text-sm text-gris">Chargement…</p>;

  if (etat.etape === "active")
    return (
      <div className="flex flex-col gap-4">
        <Alerte type="succes">La double authentification est active pour cette connexion.</Alerte>
        <Bouton type="button" onClick={() => router.push("/admin")}>
          Aller à l&apos;espace admin
        </Bouton>
      </div>
    );

  if (etat.etape === "code")
    return (
      <div className="flex flex-col gap-4">
        <p className="text-[15px]">Ouvre <b>Google Authenticator</b> sur ton téléphone et tape le code de « Sunu Campus ».</p>
        {champCode(etat.factorId, "Valider")}
      </div>
    );

  if (etat.etape === "activer")
    return (
      <div className="flex flex-col gap-4">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-[15px]">
          <li>
            Installe <b>Google Authenticator</b> sur ton téléphone (si ce n&apos;est pas déjà fait).
          </li>
          <li>Appuie sur « Activer » : un QR code va s&apos;afficher.</li>
          <li>Scanne-le avec l&apos;application, puis tape le code à 6 chiffres.</li>
        </ol>
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <Bouton type="button" chargement={chargement} onClick={activer}>
          Activer
        </Bouton>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[15px]">
        Dans Google Authenticator, appuie sur <b>+</b> puis <b>Scanner un code QR</b> :
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={etat.qr} alt="QR code à scanner" className="mx-auto h-52 w-52 rounded-xl border border-bord bg-white p-2" />
      <details className="text-[13px] text-gris">
        <summary className="cursor-pointer font-semibold">Je ne peux pas scanner</summary>
        <p className="mt-2">
          Choisis « Saisir une clé de configuration » et tape : <code className="break-all font-mono text-encre">{etat.secret}</code>
        </p>
      </details>
      {champCode(etat.factorId, "Terminer l'activation")}
    </div>
  );
}
