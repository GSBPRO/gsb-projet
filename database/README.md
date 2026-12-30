# Base MySQL de GSB

## Première installation

MySQL 8.4 doit être démarré sur le poste. Les commandes npm se lancent dans `backend`. L’installateur refuse une base déjà créée et un fichier de configuration existant. Il utilise le compte root uniquement pendant l’installation et crée un utilisateur de l’API limité à la lecture et à l’écriture dans la base choisie.

```powershell
npm ci
npm run installer
npm run comptes-demo
```

Le port local par défaut est 3306. Si MySQL écoute ailleurs, définir par exemple `$env:DB_PORT = '3307'` dans ce terminal avant l’installation. Le port retenu est enregistré dans `.env`. Les scripts MySQL manuels ci-dessous concernent la base `gsb`. Pour installer la base indépendante `gsb_test`, utiliser `npm run installer -- --test` dans `backend`.

La création manuelle suit cet ordre dans le client MySQL, lancé depuis `database` sur une instance neuve.

```sql
source schema.sql
source migrations/001_ajustements.sql
source migrations/002_sessions.sql
source migrations/003_catalogue.sql
source migrations/004_visuels.sql
source seed.sql
```

Après une installation manuelle, compléter `backend/.env` à partir de `.env.example`. Choisir un identifiant SQL réservé à cette application et un secret aléatoire distinct pour chaque usage. Dans `backend`, lancer `npm run compte-api` puis `npm run comptes-demo`. Le script de compte SQL réinitialise les droits et le mot de passe de l’utilisateur configuré. L’installateur automatique crée déjà cet utilisateur.

## Mettre à jour la version du 30 novembre

Sauvegarder et vérifier l’export avant de modifier la base. Les migrations ajoutent des colonnes et des tables une seule fois. La base du 30 novembre contient les 14 tables métier et la première migration. Vérifier la structure dans le client MySQL.

```sql
USE gsb;
SHOW TABLES;
SHOW COLUMNS FROM UTILISATEUR LIKE 'version_session';
SHOW COLUMNS FROM IMAGE_PRODUIT LIKE 'contenu_webp';
SHOW COLUMNS FROM PRODUIT LIKE 'version_fiche';
```

Si `version_session` et la table `SESSION_UTILISATEUR` sont absentes, appliquer `source migrations/002_sessions.sql`. Si les colonnes `contenu_webp`, `motif_refus` et `version_fiche` sont absentes, appliquer `source migrations/003_catalogue.sql`. Terminer par `source migrations/004_visuels.sql`, qui retire six visuels d’avis clients inventés et peut être relancée sans risque. En cas de migration partielle, comparer les colonnes au [modèle physique](../docs/MPD.md) avant de poursuivre. Conserver les produits, comptes et mots de passe existants.

Ajouter une valeur `SESSION_SECRET` aléatoire dans le fichier local `backend/.env`, suivant `.env.example`. Régler `FRONT_ORIGIN` selon le mode de lancement. Dans `backend`, lancer `npm ci`, puis recompiler le front selon le [guide principal](../README.md).

## Exporter et vérifier une sauvegarde

Dans PowerShell depuis `database`, adapter le chemin et le port à l’instance utilisée. Le répertoire de sauvegarde est exclu de Git. Conserver cet export en privé, car il comprend les comptes et les données de démonstration.

```powershell
$mysqlBin = 'C:\Program Files\MySQL\MySQL Server 8.4\bin'
$portGSB = 3306
New-Item -ItemType Directory -Force sauvegardes
$nomExport = 'sauvegardes/gsb-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.sql'
& "$mysqlBin\mysqldump.exe" -h 127.0.0.1 -P $portGSB -u root -p --single-transaction --hex-blob --no-tablespaces --default-character-set=utf8mb4 --result-file=$nomExport gsb
Get-FileHash $nomExport
& "$mysqlBin\mysql.exe" -h 127.0.0.1 -P $portGSB -u root -p --default-character-set=utf8mb4
```

Dans MySQL, choisir une base de vérification encore libre et remplacer le nom de fichier par celui de l’export. Le paramètre `--hex-blob` préserve les images ajoutées et les empreintes des sessions.

```sql
CREATE DATABASE gsb_verification CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gsb_verification;
source sauvegardes/gsb-AAAAMMJJ-HHMMSS.sql
SHOW TABLES;
SELECT COUNT(*) FROM PRODUIT;
SELECT COUNT(*) FROM IMAGE_PRODUIT;
CHECKSUM TABLE gsb.PRODUIT, gsb_verification.PRODUIT;
```

Comparer les 15 tables au modèle et à la source. Pour remettre en service une copie restaurée, créer un nouvel identifiant à droits limités sur cette copie, renouveler la clé de session et mettre à jour le fichier local de configuration.
