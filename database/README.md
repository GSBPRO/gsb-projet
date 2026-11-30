# Base de données GSB

MySQL 8, base `gsb`. Les commandes se lancent dans PowerShell, depuis le dossier `database/`.
`mysql` demande à chaque fois le mot de passe root.

```powershell
$mysql = "C:\Program Files\MySQL\MySQL Server 8.4\bin"
```

## Installer

⚠️ `schema.sql` **supprime** la base `gsb` si elle existe déjà. Sauvegarder avant.

```powershell
& "$mysql\mysql.exe" -u root -p --default-character-set=utf8mb4
```

```sql
source schema.sql
source migrations/001_ajustements.sql
source seed.sql
exit
```

Puis les comptes de démonstration (mots de passe tapés au clavier, jamais écrits dans Git) :

```powershell
cd ..\backend
npm install
npm run comptes-demo
```

Enfin le compte MySQL de l'API, limité à la lecture et à l'écriture dans `gsb` : copier `backend/.env.example` en `backend/.env`, choisir `DB_PASSWORD`, puis :

```powershell
npm run compte-api
```

Conseillé : dans `my.ini`, sous `[mysqld]`, ajouter `bind-address=127.0.0.1` et `mysqlx-bind-address=127.0.0.1` pour que MySQL ne soit joignable que depuis ce PC.

## Sauvegarder (NF13)

```powershell
mkdir -Force sauvegardes
& "$mysql\mysqldump.exe" -u root -p --single-transaction --default-character-set=utf8mb4 --result-file=sauvegardes/gsb.sql gsb
```

- `--single-transaction` : une copie cohérente, même si quelqu'un utilise le site pendant la sauvegarde.
- `--result-file` : évite que PowerShell change l'encodage des accents (ne pas utiliser `>`).
- Le dossier `sauvegardes/` est exclu de Git : il contient les hash et des données personnelles.

## Restaurer (NF13)

⚠️ Remplace le contenu des tables de `gsb` par celui de la sauvegarde.

```powershell
& "$mysql\mysql.exe" -u root -p --default-character-set=utf8mb4
```

```sql
CREATE DATABASE IF NOT EXISTS gsb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gsb;
source sauvegardes/gsb.sql
```

Pour essayer une sauvegarde sans risque, faire la même chose dans une base `gsb_restauration`.
