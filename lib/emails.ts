// Envoi des e-mails de notification avec l'API de Brevo (serveur uniquement)

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.sunucampus.com";

function echapper(t: string) {
  return t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// Gabarit simple, lisible sur téléphone, aux couleurs du site
export function gabaritEmail(titre: string, texte: string | null, lien: string, bouton: string) {
  const url = `${SITE}${lien}`;
  return `<!DOCTYPE html><html lang="fr"><body style="margin:0;background:#f4f6f3;font-family:Arial,Helvetica,sans-serif;color:#14201b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#0e6b4e;padding:18px 24px;color:#ffffff;font-size:20px;font-weight:bold">Sunu Campus</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 10px;font-size:20px;line-height:1.3">${echapper(titre)}</h1>
${texte ? `<p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#3e4b45">${echapper(texte)}</p>` : ""}
<a href="${url}" style="display:inline-block;background:#0e6b4e;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px;font-size:15px">${echapper(bouton)}</a>
</td></tr>
<tr><td style="padding:14px 24px 22px;font-size:12px;color:#6b7772;border-top:1px solid #e1e5e2">
Tu reçois cet e-mail parce que tu as un compte sur <a href="${SITE}" style="color:#0e6b4e">www.sunucampus.com</a>.
</td></tr></table></td></tr></table></body></html>`;
}

export async function envoyerEmail(a: string, sujet: string, html: string) {
  const cle = process.env.BREVO_API_KEY;
  if (!cle) throw new Error("BREVO_API_KEY manquante");
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Sunu Campus", email: "noreply@sunucampus.com" },
      to: [{ email: a }],
      subject: sujet,
      htmlContent: html,
    }),
  });
  if (!r.ok) throw new Error(`Brevo a refusé l'envoi (${r.status})`);
}
