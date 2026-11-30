# État de l'API (`features/health`)

| Fichier | Rôle |
|---|---|
| `healthRoutes.js` | les adresses de `/api/health` |
| `healthController.js` | vérifie que la base répond ; 503 sinon, sans détail technique |

| Méthode | Adresse | Accès | Réponse |
|---|---|---|---|
| GET | `/api/health` | public | 200 `{ "status": "ok", "database": "ok" }`, ou 503 `DATABASE_UNAVAILABLE` |
