# Démo Sequel (équivalent ActiveRecord)

Ce dossier reproduit fidèlement la démonstration de mapping relationnel initialement réalisée avec le gem `active_record`, mais cette fois en utilisant le gem `sequel`.

## Structure des fichiers

- `connectSqlite3.rb` : Initialisation de la connexion à la base SQLite `demoL3` via Sequel.
- `Auteur.rb` : Modèle Sequel pour la table `auteurs`.
- `Article.rb` : Modèle Sequel pour la table `articles`.
- `Commentaire.rb` : Modèle Sequel pour la table `commentaires`.
- `Test.rb` : Script interactif déroulant la démonstration pas-à-pas.
- `Structure BD demo.sql` : Script SQL de création des tables.
- `demoL3.Vide` : Base SQLite vide pré-configurée avec les tables.

## Prérequis

Assurez-vous que les gems `sequel` et `sqlite3` sont installés :
```bash
gem install sequel sqlite3
```

## Utilisation

1. Placez-vous dans le dossier `sequel` :
   ```bash
   cd sequel
   ```
2. Préparez la base vide `demoL3` (deux options possibles) :
   - **Option 1 (copie du modèle fourni)** :
     ```bash
     cp demoL3.Vide demoL3
     ```
   - **Option 2 (exécution du script SQL)** :
     ```bash
     sqlite3 demoL3 < "Structure BD demo.sql"
     ```
3. Lancez le script de test :
   ```bash
   ruby Test.rb
   ```

## Tableau comparatif : ActiveRecord vs Sequel

| Concept | ActiveRecord | Sequel |
|---|---|---|
| **Connexion** | `ActiveRecord::Base.establish_connection(...)` | `DB = Sequel.sqlite(...)` ou `Sequel.connect(...)` |
| **Classe de base** | `class Model < ActiveRecord::Base` | `class Model < Sequel::Model` |
| **Relation 1-N (côté N)** | `belongs_to :auteur` | `many_to_one :auteur` |
| **Relation 1-N (côté 1)** | `has_many :articles` | `one_to_many :articles` |
| **Définition de la table** | Déduite du nom de classe | Déduite du nom de classe ou `Sequel::Model(:nom_table)` |

