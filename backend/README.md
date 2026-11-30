# API GSB (back-end)

Node.js + Express 5 + MySQL 8. Plan : [`docs/FEUILLE_DE_ROUTE_BACK.md`](../docs/FEUILLE_DE_ROUTE_BACK.md).
Base de données : [`database/README.md`](../database/README.md).

## Lancer l'API

À faire une fois, avec la base déjà installée :

1. `npm install`
2. Copier `.env.example` en `.env`, choisir `DB_PASSWORD` et vérifier `FRONT_ORIGIN` (l'adresse du front). **`.env` ne va jamais dans Git.**
3. `npm run compte-api`

Ensuite, à chaque fois : `npm run dev`, puis ouvrir <http://127.0.0.1:3000/api/health>.

Avec le front : lancer aussi `npm run dev` dans `frontend/`, puis ouvrir <http://localhost:5173>. Vite relaie les adresses `/api` vers l'API (`frontend/vite.config.js`).

| Commande | Rôle |
|---|---|
| `npm run dev` | lance l'API et la relance à chaque modification |
| `npm start` | lance l'API une fois |
| `npm run compte-api` | crée le compte MySQL de l'API, limité à la lecture et à l'écriture dans `gsb` |
| `npm run comptes-demo` | crée les comptes de démonstration (mots de passe tapés au clavier) |

## Organisation du code

Plan général : [`src/README.md`](src/README.md). Chaque fonctionnalité a son propre README.

| Script | Rôle |
|---|---|
| `scripts/creer-compte-api.js` | voir `npm run compte-api` |
| `scripts/creer-comptes-demo.js` | voir `npm run comptes-demo` |
| `scripts/askHidden.js` | demande un mot de passe sans l'afficher |

## Routes

| Méthode | Adresse | Accès | Réponse |
|---|---|---|---|
| GET | `/api/health` | public | 200 si l'API et la base répondent, 503 sinon |

## Erreurs

Toutes les erreurs ont la même forme :

```json
{ "error": { "code": "NOT_FOUND", "message": "Cette adresse n’existe pas." } }
```

`code` sert au front pour reconnaître l'erreur, `message` est affichable à l'utilisateur.

| Statut | Code | Quand |
|---|---|---|
| 400 | `INVALID_JSON`, `BAD_REQUEST` | requête incorrecte |
| 403 | `FORBIDDEN_ORIGIN` | requête envoyée par un autre site que `FRONT_ORIGIN` |
| 404 | `NOT_FOUND` | adresse inconnue |
| 413 | `TOO_LARGE` | données trop volumineuses |
| 500 | `INTERNAL_ERROR` | erreur imprévue, le détail est dans `logs/` |
| 503 | `DATABASE_UNAVAILABLE` | MySQL ne répond pas |

## Journal

`logs/erreurs-AAAA-MM-JJ.log` et `logs/admin-AAAA-MM-JJ.log`, une ligne JSON par événement, exclus de Git.
Les comptes sont notés par leur id, jamais par leur e-mail (NF05). Les champs sensibles sont masqués.
