import { Link } from 'react-router-dom';
import Logo from '../components/ui/Logo.jsx';
import './InformationPage.css';

export default function InformationPage() {
  return (
    <main className="information">
      <Logo />
      <h1>Mentions légales et confidentialité</h1>
      <p>
        Cette démonstration du BTS SIO présente la boutique fictive du laboratoire Galaxy Swiss Bourdin.
        L’équipe du projet GSB édite et héberge cette version en local. Les commandes, paiements et
        livraisons sont simulés. Utilisez uniquement des informations fictives.
      </p>
      <h2>Informations utilisées</h2>
      <p>
        L’administrateur crée les comptes. Le nom, le prénom, l’adresse électronique, le téléphone
        et le rôle servent à identifier le compte et ses droits. Un professionnel renseigne sa profession,
        son identifiant de démonstration et, s’il le souhaite, une adresse proposée à la livraison. Un fournisseur est associé à son laboratoire.
      </p>
      <p>
        Le professionnel et les administrateurs peuvent consulter ses commandes, dont l’adresse de
        livraison fictive. Le fournisseur gère les fiches de son laboratoire. Le paiement enregistre
        un résultat de simulation. Aucune coordonnée bancaire n’est demandée.
      </p>
      <h2>Marques et visuels</h2>
      <p>
        Les marques citées appartiennent à leurs propriétaires, sans lien ni partenariat avec ce projet
        scolaire. Les visuels sont des reconstitutions, en partie générées par IA. Les emballages, prix et
        stocks sont fictifs et ne constituent pas une information médicale.
      </p>
      <h2>Session et conservation</h2>
      <p>
        Un cookie de session, nécessaire pour rester connecté, expire après huit heures au plus.
        La déconnexion met fin à la session. Cette version utilise des ressources locales et ne
        dépose aucun cookie publicitaire ou de mesure d’audience.
      </p>
      <p>
        Les données de démonstration restent dans la base locale jusqu’à sa réinitialisation.
        Les journaux techniques et d’administration sont conservés six mois et nettoyés au démarrage
        du serveur. Pour consulter, corriger ou retirer vos données, contactez l’administrateur
        qui vous a remis le compte.
      </p>
      <Link to="/connexion">Retour à GSB</Link>
    </main>
  );
}
