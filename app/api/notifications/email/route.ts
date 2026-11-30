// Appelée par la base de données (pg_net) à chaque nouvelle notification.
// Décide s'il faut envoyer un e-mail, puis l'envoie avec Brevo.
//
// Règles :
//   • carte à vérifier (admin) et carte trouvée : e-mail tout de suite ;
//   • nouveau message : on attend 90 secondes ; si l'étudiant a déjà lu, pas d'e-mail ;
//     et au maximum 1 e-mail par conversation toutes les 24 heures.
import { after, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { envoyerEmail, gabaritEmail } from "@/lib/emails";

export const maxDuration = 150;

type Notification = {
  id: string;
  user_id: string;
  type: "carte_a_verifier" | "carte_trouvee" | "message";
  titre: string;
  texte: string | null;
  lien: string;
  lu: boolean;
  email_envoye_le: string | null;
};

const BOUTONS: Record<Notification["type"], string> = {
  carte_a_verifier: "Vérifier les cartes",
  carte_trouvee: "Voir la carte trouvée",
  message: "Lire le message",
};

function clientAdmin() {
  // Clé secrète : uniquement dans les variables d'environnement de Vercel, jamais dans le code
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const attendre = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

async function traiter(id: string) {
  const supabase = clientAdmin();
  const lire = async () =>
    (await supabase.from("notifications").select("*").eq("id", id).maybeSingle<Notification>()).data;

  let n = await lire();
  if (!n || n.email_envoye_le) return;

  if (n.type === "message") {
    await attendre(90_000);
    n = await lire();
    if (!n || n.lu) return; // déjà lu sur le site : pas besoin d'e-mail

    const depuis = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", n.user_id)
      .eq("lien", n.lien)
      .gte("email_envoye_le", depuis);
    if ((count ?? 0) > 0) return; // déjà un e-mail pour cette conversation aujourd'hui
  }

  const { data: compte } = await supabase.auth.admin.getUserById(n.user_id);
  const email = compte?.user?.email;
  if (!email) return;

  await envoyerEmail(email, n.titre, gabaritEmail(n.titre, n.texte, n.lien, BOUTONS[n.type]));
  await supabase.from("notifications").update({ email_envoye_le: new Date().toISOString() }).eq("id", n.id);
}

export async function POST(request: NextRequest) {
  const secret = process.env.NOTIF_SECRET;
  if (!secret || request.headers.get("x-sunu-secret") !== secret) {
    return Response.json({ erreur: "non autorisé" }, { status: 401 });
  }

  const { id } = (await request.json().catch(() => ({}))) as { id?: string };
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return Response.json({ erreur: "id invalide" }, { status: 400 });
  }

  // Réponse immédiate à la base ; le travail continue après (attente, envoi)
  after(async () => {
    try {
      await traiter(id);
    } catch (e) {
      console.error("Notification e-mail :", e);
    }
  });
  return Response.json({ ok: true });
}
