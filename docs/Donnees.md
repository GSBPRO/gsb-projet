# Données de la démonstration

Le site du BTS fonctionne avec des comptes et des transactions fictifs sur un poste local. Les coordonnées bancaires et les données de patients sont hors du scénario. Utiliser uniquement des identités, identifiants professionnels et adresses inventés.

| Données | Usage | Accès dans l’application | Conservation sur le poste |
|---|---|---|---|
| Nom, prénom, e-mail, téléphone et rôle | Identifier le compte et gérer les droits | Titulaire et administrateurs. Les administrateurs voient le nom associé aux commandes | Jusqu’à suppression du compte ou remise à zéro de la démo |
| Profession et numéro professionnel | Identifier le profil de test et éviter les doublons | Titulaire et administrateurs | Même durée que le compte professionnel |
| Adresse professionnelle, code postal et ville (facultatifs) | Proposer une adresse de livraison au moment de commander | Titulaire. L’API des comptes la transmet aussi aux administrateurs | Même durée que le compte professionnel |
| Laboratoire du fournisseur | Limiter la gestion aux produits du laboratoire | Fournisseur et administrateurs. Le nom du laboratoire apparaît sur les articles publiés | Durée du compte ou de sa relation au laboratoire |
| Empreinte du mot de passe | Vérifier les connexions | Serveur uniquement | Jusqu’au remplacement ou à la suppression du compte |
| Identifiant de session et version du compte | Maintenir la connexion, la révoquer après une désactivation ou un changement de mot de passe | Cookie signé HttpOnly côté navigateur et empreinte en base côté serveur | Huit heures maximum pour une session active. Les lignes expirées sont purgées lors de l’enregistrement de sessions |
| Panier | Retrouver les articles après reconnexion | Professionnel concerné | Jusqu’à suppression des articles ou validation |
| Adresse fictive, lignes, montants et suivi de commande | Présenter l’historique, le paiement simulé et la livraison | Professionnel concerné et administrateurs | Jusqu’à réinitialisation de la base de démo. Désactivation possible en présence de commandes |
| Photos déposées et fiches | Présenter et valider les produits | Fournisseur concerné et administrateurs. Tous les profils pour les produits publiés | Jusqu’au remplacement, à la suppression autorisée ou à la réinitialisation |
| Journaux d’erreur et d’administration | Diagnostiquer les erreurs et retracer les actions | Équipe qui administre le poste | Six mois, nettoyage au démarrage |
| Exports de la base | Préparer la restauration | Personnes ayant accès au dossier local de sauvegarde | Supprimer les copies devenues inutiles à la fin de la démonstration |

La page [Informations](../frontend/src/pages/InformationPage.jsx) est accessible depuis la connexion et les écrans connectés. Elle indique à qui adresser une demande de correction. La version locale utilise un cookie de session fonctionnel. Les polices et les images sont servies localement.

Ce registre décrit le fonctionnement technique retenu pour la démonstration. La durée de conservation des exports et des comptes désactivés relève de l’organisation du poste par l’équipe.
