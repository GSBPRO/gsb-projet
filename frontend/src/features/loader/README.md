# Écran de chargement (`features/loader`)

## Ordre de lecture : l’écran de chargement

L’ordre dans lequel les fichiers servent à la page d’accueil :

1. `useReadyWithTimeout.js` : indique si la page est prête.
2. `PageLoader.jsx` : affiche l’écran tant qu’elle ne l’est pas.
3. `DotMolecule.jsx` : dessine la molécule en points.
4. `moleculeDots.js` : donne la place de chaque point.

## Fichiers

| Fichier | Rôle |
|---|---|
| `PageLoader.jsx` + `.css` | l'écran plein écran, qui s'efface en fondu |
| `DotMolecule.jsx` + `.css` | les petits points qui forment la molécule puis respirent |
| `moleculeDots.js` | calcule la place, le départ et le retard de chaque point |
| `useReadyWithTimeout.js` | l'état « prêt », avec une durée minimale et une durée maximale |
