# Serveur GSB

Le serveur Express fournit les routes métier et sert la version compilée de React depuis `frontend/dist`. Il se connecte à MySQL par un compte limité aux données d’une seule base. [Installation de la démo](../README.md) · [Guide MySQL](../database/README.md) · [Liste des routes](../docs/API.md)

## Commandes depuis backend

| Commande | Fonction |
|---|---|
| `npm ci` | Installe les versions enregistrées dans le fichier de verrouillage |
| `npm run installer` | Crée une base neuve, charge le catalogue et génère le fichier privé `.env` |
| `npm run comptes-demo` | Ajoute les quatre comptes de démonstration avec les mots de passe choisis au clavier |
| `npm run compte-api` | Configure manuellement le compte SQL indiqué dans `.env` en réinitialisant ses droits. Réservé à une installation manuelle |
| `npm start` | Démarre sur l’adresse locale définie dans le fichier de configuration |
| `npm run dev` | Redémarre le processus Node après une modification |
| `npm test` | Lance les tests unitaires. Les parcours MySQL nécessitent la base de test |
| `npm run installer -- --test` | Prépare une base `gsb_test` et un compte SQL dédiés aux tests |
| `npm run test:api` | Exécute les parcours d’intégration sur cette base |

## Configuration et diagnostic

Le fichier [.env.example](.env.example) décrit les variables attendues. `FRONT_ORIGIN` correspond à l’adresse exacte affichée dans le navigateur, protocole et port compris. Avec Vite, l’adresse est `http://localhost:5173`. Avec la version compilée, elle est `http://localhost:3000`. La clé `SESSION_SECRET` sert à signer les cookies. La changer invalide les cookies existants.

`GET /api/health` vérifie la disponibilité de MySQL et renvoie 503 en cas d’indisponibilité. Les erreurs destinées à l’interface comportent un code et un message, ainsi que des précisions éventuelles sur les champs à corriger.

Le dossier local `logs/` contient les fichiers journaliers d’erreurs et d’actions administratives. La purge des journaux de plus de six mois s’exécute au démarrage. Les fichiers de configuration locaux et les journaux sont exclus de Git.

[Structure du serveur](src/README.md) · [Recette](../docs/Recette.md)
