# Page d'accueil (`features/home`)

Les couches, de l'arrière vers l'avant : `background` → `particles` → `pills` → texte (`HeroContent`).

## Ordre de lecture : l’affichage de l’accueil

L’ordre dans lequel les fichiers s’appellent :

1. `HomePage.jsx` : affiche l’écran de chargement, puis l’accueil.
2. `HomeVideoBand.jsx` : affiche le bandeau vidéo.
3. `HomeHero.jsx` : assemble les couches.
4. `background/`, `particles/` et `pills/` : affichent le décor.
5. `HeroContent.jsx` : affiche le texte et le bouton.
6. `molecule/` : charge et affiche la molécule 3D.

## Fichiers

| Fichier ou dossier | Rôle |
|---|---|
| `HomePage.jsx` | affiche l'écran de chargement, puis l'accueil avec son apparition |
| `HomeVideoBand.jsx` + `.css` | le bandeau vidéo en haut de l'accueil |
| `HomeHero.jsx` + `.css` | assemble les couches sur toute la largeur de l'écran |
| `HeroContent.jsx` + `.css` | le texte, le bouton et l'emplacement de la molécule 3D |
| `background/` | le paysage glacé : image (`images/`), zoom, souris (`useMouseParallax`), eau qui ondule (`WaterRipple`) |
| `particles/` | les points de lumière qui montent (`LightParticles` + `useLightParticles`) |
| `pills/` | les gélules qui tombent, s'empilent (`usePillPile`) et sautent au survol (`usePillHover`) |
| `molecule/` | la molécule de verre 3D : composant, chargement à part, branchement React, scène Three.js et forme |
