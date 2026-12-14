# Planning et suivi de la livraison

La remise est fixée au **31 décembre 2026**. Le Gantt reprend les échéances du cahier des charges. La seconde partie distingue le travail visible dans le dépôt et les validations à organiser en équipe.

```mermaid
gantt
    title GSB · Calendrier prévu en 2026
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    todayMarker off
    section Conception
    Analyse des besoins             :analyse, 2026-09-16, 2026-10-02
    Modèles et maquettes            :conception, after analyse, 2026-10-23
    section Réalisation
    Base et structure technique     :socle, after conception, 2026-11-13
    Fonctions métier                :metier, after socle, 2026-12-09
    section Livraison
    Tests et corrections            :tests, after metier, 2026-12-25
    Dossier et démonstration        :dossier, after tests, 2026-12-31
    Remise                          :milestone, remise, 2026-12-31, 0d
```

## État constaté le 14 décembre

| Travail | Point vérifiable | Tickets |
|---|---|---|
| Besoins et conception | Cahier des charges en septembre, maquettes et modèles initiaux en octobre | [1 à 7](https://github.com/GSBPRO/gsb-projet/issues?q=is%3Aissue%20is%3Aclosed) |
| Architecture et planning | [Architecture](Architecture.md), calendrier ci-dessus et [référence API](API.md) | [8](https://github.com/GSBPRO/gsb-projet/issues/8), [9](https://github.com/GSBPRO/gsb-projet/issues/9) |
| React et Express | Écrans React disponibles en novembre. MySQL et Express en place le 30 novembre | [10](https://github.com/GSBPRO/gsb-projet/issues/10), [11](https://github.com/GSBPRO/gsb-projet/issues/11) |
| Parcours métier | Intégration de la version commune le 14 décembre. Les trois rôles lisent et modifient les données selon leurs droits | [12](https://github.com/GSBPRO/gsb-projet/issues/12) à [19](https://github.com/GSBPRO/gsb-projet/issues/19) |
| Tests, corrections et installation | [Résultats de recette](Recette.md), déploiement local sur une instance MySQL dédiée | [20](https://github.com/GSBPRO/gsb-projet/issues/20), [21](https://github.com/GSBPRO/gsb-projet/issues/21) |
| Dossier et présentation | [Scénario de soutenance](Soutenance.md), modèles et guides disponibles | [22](https://github.com/GSBPRO/gsb-projet/issues/22), [23](https://github.com/GSBPRO/gsb-projet/issues/23) |

## Calendrier proposé pour la validation en équipe

| Échéance | À valider | Dépendance |
|---|---|---|
| 18 décembre | Relire les changements, attribuer les tickets dans GitHub Projects et décider des fusions | Branche intégrée et sauvegarde accessibles |
| 22 décembre | Réinstaller sur le poste de présentation, vérifier les comptes et les sauvegardes | MySQL 8.4 disponible |
| 25 décembre | Rejouer les huit scénarios et traiter les retours | Installation et données de démonstration validées |
| 29 décembre | Répéter la soutenance avec les trois profils, y compris le plan de secours | Recette validée en équipe |
| 31 décembre | Remettre le dépôt retenu et les documents associés | Relecture finale par les deux membres |

La branche de livraison part de `back/socle-express` qui contient déjà le travail de `back/base-donnees` et de `rezki`. Avant de fusionner la [demande nº 24](https://github.com/GSBPRO/gsb-projet/pull/24), comparer son contenu aux branches retenues. Les états des tickets et les affectations du tableau partagé restent à valider avec l’équipe.
