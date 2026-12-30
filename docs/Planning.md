# Planning et suivi de la livraison

La remise est fixée au **31 décembre 2026**. L’[avenant au cahier des charges](Avenant.md) précise la répartition actuelle entre les trois membres du groupe.

## Responsabilités et contrôles à refaire en équipe

| Responsable | Partie | Tickets associés | Vérification sur le poste de présentation |
|---|---|---|---|
| Rezki Zouaoui | Catalogue | [14](https://github.com/GSBPRO/gsb-projet/issues/14) et [19](https://github.com/GSBPRO/gsb-projet/issues/19) | Vérifier qu’un produit apparaît après acceptation, puis le retrouver par nom, catégorie et disponibilité. |
| Kelian Luye | Connexion | [12](https://github.com/GSBPRO/gsb-projet/issues/12) | Vérifier le changement obligatoire du mot de passe et la fermeture de session. |
| Rayan | Panier | [15](https://github.com/GSBPRO/gsb-projet/issues/15) | Recalculer les totaux après un changement de quantité et vérifier que le panier est conservé après un refus. |

Le [suivi de l’équipe](suivi-equipe.html) donne les liens vers le code de chaque partie. Les tickets indiquent le périmètre des travaux. Leur attribution dans GitHub Projects reste à vérifier avec le groupe.

## Calendrier initial

![Diagramme de Gantt du projet](GSB_Gantt.png)

Le Gantt reprend les échéances des [six jalons GitHub](https://github.com/GSBPRO/gsb-projet/milestones). Les dates réelles d’intégration figurent sous le diagramme.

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

## État constaté le 14 décembre 2026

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
| 18 décembre | Relire les changements, vérifier les affectations dans GitHub Projects et décider des fusions | Branche intégrée et sauvegarde accessibles |
| 22 décembre | Réinstaller sur le poste de présentation, vérifier les comptes et les sauvegardes | MySQL 8.4 disponible |
| 25 décembre | Rejouer les huit scénarios et traiter les retours | Installation et données de démonstration validées |
| 29 décembre | Répéter la soutenance avec les trois profils, y compris le plan de secours | Recette validée en équipe |
| 31 décembre | Remettre le dépôt retenu et les documents associés | Relecture finale par les trois membres |

La livraison `livraison/gsb-bts-2026-12-14` part de la version commune `gsb/finition-bts` au commit `096e9d9`. Elle intègre déjà la base de données. Avant toute fusion de la [demande nº 24](https://github.com/GSBPRO/gsb-projet/pull/24), comparer son contenu avec la branche retenue pour la remise.
