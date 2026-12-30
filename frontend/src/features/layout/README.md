# Mise en page (`features/layout`)

Ce qui entoure toutes les pages connectées : professionnel, fournisseur et administrateur (chacun voit ses onglets).

## Ordre de lecture : l’affichage d’une page

L’ordre dans lequel les fichiers s’appellent quand une page connectée s’affiche :

1. `AppLayout.jsx` : place l’en-tête, puis la page en cours.
2. `usePageTransition.js` : anime l’arrivée sur une nouvelle page.
3. `Header.jsx` : affiche l’en-tête.
4. `navLinks.js` : donne les onglets du profil connecté.
5. `useMenuToggle.js` : ouvre et ferme le menu du catalogue.
6. `SlideTabs.jsx` : affiche les onglets.
7. `useSlidingCursor.js` : place la gélule sur l’onglet actif.

## Fichiers

| Fichier | Rôle |
|---|---|
| `AppLayout.jsx` + `.css` | la mise en page commune aux trois profils : l'en-tête, puis la page en cours |
| `navLinks.js` | les onglets de l'en-tête selon le profil |
| `Header.jsx` + `.css` | l'en-tête : logo, onglets, menu du catalogue (avec voile), panier, utilisateur, déconnexion |
| `SlideTabs.jsx` + `.css` | les onglets avec la gélule animée au changement de page |
| `useSlidingCursor.js` | calcule où placer la gélule et quand relancer son animation |
| `useMenuToggle.js` | ouvre / ferme le menu du catalogue, le referme au changement de page et rend le focus à l'onglet |
| `usePageTransition.js` | relance l'animation d'entrée à chaque nouvelle page (pas au premier affichage) et remonte en haut |
