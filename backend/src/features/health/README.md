# État de l'API (`features/health`)

## Ordre de lecture : vérifier l’état de l’API

Le chemin suivi par `GET /api/health` :

1. `healthRoutes.js` : reçoit la demande et appelle `getHealth`.
2. `healthController.js` : `getHealth` vérifie que MySQL répond, puis renvoie le résultat.

## Fichiers

| Fichier | Rôle |
|---|---|
| `healthRoutes.js` | les adresses de `/api/health` |
| `healthController.js` | vérifie que la base répond ; 503 sinon, sans détail technique |

| Méthode | Adresse | Accès | Réponse |
|---|---|---|---|
| GET | `/api/health` | public | 200 `{ "status": "ok", "database": "ok" }`, ou 503 `DATABASE_UNAVAILABLE` |
