import type { Metadata } from "next";
import PageTexte from "@/components/PageTexte";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Quelles données Sunu Campus collecte, pourquoi, qui peut les voir, combien de temps elles sont gardées et comment exercer tes droits.",
};

const Mail = () => (
  <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-vert">
    {CONTACT_EMAIL}
  </a>
);

export default function Confidentialite() {
  return (
    <PageTexte
      titre="Politique de confidentialité"
      intro={
        <p>
          Sunu Campus est une plateforme réservée aux étudiants de l&apos;UCAD. Cette page explique, simplement, quelles informations nous
          collectent, pourquoi, qui peut les voir et combien de temps nous les gardons. Elle respecte la loi sénégalaise n° 2008-12 du 25
          janvier 2008 sur la protection des données à caractère personnel.
        </p>
      }
    >
      <section>
        <h2>1. Qui est responsable de tes données ?</h2>
        <p>
          Sunu Campus est un projet étudiant indépendant, créé et géré par Mamadou Moustapha Gning, étudiant à l&apos;UCAD. Il est le
          responsable du traitement de tes données. Pour toute question : <Mail />.
        </p>
      </section>

      <section>
        <h2>2. Les informations que nous collectons</h2>
        <p>
          <b>À l&apos;inscription :</b>
        </p>
        <ul>
          <li>ton prénom, ton nom, ton adresse e-mail et ton numéro de téléphone ;</li>
          <li>ta faculté et ton niveau ;</li>
          <li>ton numéro de carte étudiant et une photo de ta carte, pour vérifier que tu es bien étudiant à l&apos;UCAD ;</li>
          <li>ton mot de passe, enregistré sous une forme chiffrée : personne ne peut le lire, pas même l&apos;administrateur.</li>
        </ul>
        <p className="mt-3">
          <b>Quand tu utilises le site :</b>
        </p>
        <ul>
          <li>tes annonces (titre, description, prix, photos, lieu de rencontre) ;</li>
          <li>tes déclarations d&apos;objets perdus ou trouvés ;</li>
          <li>tes messages privés avec les autres étudiants ;</li>
          <li>tes messages sur le mur anonyme et tes réponses ;</li>
          <li>tes favoris, tes signalements et tes notifications.</li>
        </ul>
        <p className="mt-3">
          Le site utilise uniquement les cookies nécessaires pour te garder connecté. <b>Pas de publicité, pas de pistage, pas de revente
          de données.</b>
        </p>
      </section>

      <section>
        <h2>3. Pourquoi nous les utilisons</h2>
        <ul>
          <li>Vérifier que chaque compte appartient à un vrai étudiant de l&apos;UCAD.</li>
          <li>Faire fonctionner les services : annonces, messages, objets perdus, mur anonyme.</li>
          <li>T&apos;envoyer des notifications utiles (nouveau message, carte retrouvée, changement de mot de passe).</li>
          <li>Garder la plateforme sûre : traiter les signalements, bloquer les comptes qui ne respectent pas la charte.</li>
        </ul>
        <p className="mt-3">Nous n&apos;utilisons jamais tes données pour autre chose, et nous ne les vendons à personne.</p>
      </section>

      <section>
        <h2>4. Qui peut voir quoi ?</h2>
        <ul>
          <li>
            <b>Les autres étudiants inscrits</b> voient ton prénom, ton nom, ta faculté, ton niveau et tes annonces. Sur une annonce, seuls
            ton prénom et l&apos;initiale de ton nom sont affichés. Les personnes qui ne sont pas inscrites ne voient rien.
          </li>
          <li>
            <b>Tes messages privés</b> ne sont visibles que par toi et la personne avec qui tu parles.
          </li>
          <li>
            <b>Sur le mur anonyme</b>, les autres étudiants ne savent jamais qui a écrit. Seul l&apos;administrateur peut le savoir, et
            uniquement pour traiter un signalement (insulte, harcèlement, menace…).
          </li>
          <li>
            <b>Ton numéro de carte, la photo de ta carte, ton e-mail et ton téléphone</b> ne sont jamais affichés aux autres étudiants. Seul
            l&apos;administrateur (ou un modérateur qu&apos;il a désigné) voit la carte, le temps de la vérifier.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Combien de temps nous les gardons</h2>
        <ul>
          <li>
            <b>Photo de la carte étudiant :</b> supprimée automatiquement dès que ta carte est validée ou refusée. Nous gardons seulement le
            numéro et la décision.
          </li>
          <li>
            <b>Photos des annonces vendues :</b> supprimées environ 14 jours après la vente.
          </li>
          <li>
            <b>Annonces, objets, messages et publications que tu supprimes :</b> effacés du site, avec leurs photos.
          </li>
          <li>
            <b>Ton compte :</b> gardé tant que tu l&apos;utilises. Si tu demandes sa suppression, ton compte et tout ce qui y est lié
            (annonces, messages, publications, favoris) sont effacés.
          </li>
        </ul>
      </section>

      <section>
        <h2>6. Où sont stockées tes données ?</h2>
        <p>Pour fonctionner, Sunu Campus utilise trois services techniques reconnus, qui n&apos;ont pas le droit d&apos;utiliser tes données pour eux-mêmes :</p>
        <ul>
          <li>
            <b>Supabase</b> : base de données et photos, sur des serveurs situés en Irlande (Union européenne) ;
          </li>
          <li>
            <b>Vercel</b> : hébergement du site ;
          </li>
          <li>
            <b>Brevo</b> (France) : envoi des e-mails.
          </li>
        </ul>
        <p className="mt-3">
          Tes données sont donc hébergées hors du Sénégal, dans des pays soumis à des règles strictes de protection des données
          (règlement européen RGPD).
        </p>
      </section>

      <section>
        <h2>7. Comment nous protégeons tes données</h2>
        <ul>
          <li>Connexion chiffrée (HTTPS) sur tout le site.</li>
          <li>Mots de passe chiffrés, jamais lisibles.</li>
          <li>Accès limité : chaque étudiant ne peut lire que ce qui le concerne ; les règles sont appliquées directement dans la base de données.</li>
          <li>Compte administrateur protégé par une double authentification (code sur téléphone).</li>
          <li>Photos des cartes stockées dans un espace privé, puis supprimées après vérification.</li>
        </ul>
      </section>

      <section>
        <h2>8. Tes droits</h2>
        <p>Selon la loi n° 2008-12, tu peux à tout moment :</p>
        <ul>
          <li>demander à savoir quelles informations nous avons sur toi ;</li>
          <li>faire corriger une information fausse ;</li>
          <li>t&apos;opposer à un traitement ;</li>
          <li>demander la suppression de ton compte et de tes données.</li>
        </ul>
        <p className="mt-3">
          Écris-nous à <Mail /> depuis l&apos;adresse e-mail de ton compte. Nous répondons au plus tard sous un mois.
        </p>
        <p className="mt-3">
          Si tu estimes que tes droits ne sont pas respectés, tu peux saisir la Commission de protection des données personnelles (CDP) :{" "}
          <a href="https://www.cdp.sn" className="font-bold text-vert" rel="noopener noreferrer" target="_blank">
            www.cdp.sn
          </a>
          .
        </p>
      </section>

      <section>
        <h2>9. Modifications</h2>
        <p>
          Si cette politique change, la nouvelle version sera publiée sur cette page avec sa date de mise à jour. En cas de changement
          important, tu seras prévenu sur le site.
        </p>
      </section>
    </PageTexte>
  );
}
