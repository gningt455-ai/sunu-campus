import type { Metadata } from "next";
import Link from "next/link";
import PageTexte from "@/components/PageTexte";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Charte d'utilisation",
  description: "Les règles de Sunu Campus : respect, contenus interdits, ventes entre étudiants, mur anonyme et sanctions.",
};

export default function Charte() {
  return (
    <PageTexte
      titre="Charte d'utilisation"
      intro={
        <p>
          Sunu Campus est un espace de confiance entre étudiants de l&apos;UCAD. En créant ton compte, tu acceptes ces règles. Elles sont
          simples : respecte les autres et utilise la plateforme honnêtement.
        </p>
      }
    >
      <section>
        <h2>1. Un compte, un vrai étudiant</h2>
        <ul>
          <li>Chaque compte appartient à un étudiant de l&apos;UCAD, vérifié avec sa carte étudiant.</li>
          <li>Tu t&apos;inscris avec ta propre identité et ta propre carte. Utiliser la carte ou le nom de quelqu&apos;un d&apos;autre est interdit.</li>
          <li>Ton compte est personnel : ne le prête pas et ne partage jamais ton mot de passe.</li>
        </ul>
      </section>

      <section>
        <h2>2. Le respect avant tout</h2>
        <p>Sont interdits, partout sur le site (annonces, messages, mur anonyme, réponses) :</p>
        <ul>
          <li>les insultes, menaces, moqueries et le harcèlement ;</li>
          <li>les propos haineux visant une ethnie, une religion, une région, un sexe ou un handicap ;</li>
          <li>les contenus à caractère sexuel ou choquant ;</li>
          <li>les fausses informations destinées à nuire à quelqu&apos;un ;</li>
          <li>la publication d&apos;informations privées sur une autre personne (numéro, adresse, photos, captures de conversations) sans son accord.</li>
        </ul>
      </section>

      <section>
        <h2>3. Ce qu&apos;on ne vend pas sur Sunu Campus</h2>
        <ul>
          <li>
            <b>Les codifications</b> (places en chambre) : elles sont attribuées par le COUD et ne s&apos;achètent pas.
          </li>
          <li>
            <b>Les logiciels piratés, « cracks » et clés de licence illégales.</b> Tu peux proposer ton aide pour installer des logiciels
            gratuits ou des logiciels dont la personne possède la licence.
          </li>
          <li>Les sujets d&apos;examen, les notes, les travaux faits à la place d&apos;un autre étudiant.</li>
          <li>Les produits illégaux ou dangereux : drogues, armes, médicaments, alcool.</li>
          <li>Les objets volés ou contrefaits, et les documents officiels (cartes, attestations, diplômes).</li>
          <li>Les arnaques : « placements » d&apos;argent, jeux d&apos;argent, chaînes, offres trop belles pour être vraies.</li>
        </ul>
      </section>

      <section>
        <h2>4. Acheter et vendre entre étudiants</h2>
        <ul>
          <li>Décris honnêtement ce que tu vends, avec de vraies photos et un vrai prix.</li>
          <li>Marque ton annonce « Vendue » dès que l&apos;article est parti.</li>
          <li>
            Rencontrez-vous dans un lieu fréquenté du campus, de jour. Vérifie l&apos;article <b>avant</b> de payer, et n&apos;envoie
            jamais d&apos;argent (Wave, Orange Money…) pour un objet que tu n&apos;as pas vu.
          </li>
          <li>
            Pour la nourriture, le vendeur est responsable de la fraîcheur et de l&apos;hygiène de ce qu&apos;il propose.
          </li>
          <li>
            Sunu Campus met les étudiants en relation mais ne participe pas aux ventes et ne gère aucun paiement. Chaque vente se fait
            sous la responsabilité de l&apos;acheteur et du vendeur.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Objets perdus et trouvés</h2>
        <ul>
          <li>Si tu trouves un objet, rends-le gratuitement. Exiger de l&apos;argent pour le rendre est interdit.</li>
          <li>
            Ne publie jamais la photo d&apos;une carte d&apos;étudiant ou d&apos;une pièce d&apos;identité : indique seulement le nom écrit
            dessus. L&apos;étudiant concerné sera prévenu automatiquement.
          </li>
          <li>Ne réclame pas un objet qui n&apos;est pas à toi.</li>
        </ul>
      </section>

      <section>
        <h2>6. Le mur anonyme</h2>
        <ul>
          <li>Les autres étudiants ne savent pas qui a écrit. Profites-en pour poser tes questions librement.</li>
          <li>
            L&apos;anonymat n&apos;est pas une protection contre les abus : en cas de signalement grave, l&apos;administrateur peut voir
            l&apos;auteur et bloquer son compte.
          </li>
          <li>Ne cite pas le nom d&apos;une personne pour l&apos;accuser, l&apos;humilier ou la dénoncer.</li>
        </ul>
      </section>

      <section>
        <h2>7. Signalements et sanctions</h2>
        <ul>
          <li>Chaque annonce, publication ou message peut être signalé. Un contenu signalé 3 fois est masqué en attendant une décision.</li>
          <li>Selon la gravité, l&apos;équipe peut supprimer le contenu, refuser une inscription ou bloquer le compte, sans préavis.</li>
          <li>Les faits graves (menaces, escroquerie, usurpation d&apos;identité) peuvent être signalés aux autorités compétentes.</li>
        </ul>
      </section>

      <section>
        <h2>8. Contact</h2>
        <p>
          Une question, un problème, un compte bloqué par erreur ? Écris à{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-vert">
            {CONTACT_EMAIL}
          </a>
          . Pour savoir comment tes données sont protégées, lis la{" "}
          <Link href="/confidentialite" className="font-bold text-vert">
            politique de confidentialité
          </Link>
          .
        </p>
      </section>
    </PageTexte>
  );
}
