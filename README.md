<p align="center">
  <img src="docs/banner.svg" alt="Magic: The Gathering Collection" width="100%">
</p>


<p align="center">
  <img alt="PHP" src="https://img.shields.io/badge/PHP-MVC-777BB4?logo=php&logoColor=white">
  <img alt="Twig" src="https://img.shields.io/badge/Twig-3-8DC13F">
  <img alt="three.js" src="https://img.shields.io/badge/three.js-3D-000000?logo=threedotjs&logoColor=white">
  <img alt="MariaDB" src="https://img.shields.io/badge/MariaDB-PDO-003545?logo=mariadb&logoColor=white">
  <img alt="PHPUnit" src="https://img.shields.io/badge/tests-PHPUnit-366488">
  <img alt="Scryfall" src="https://img.shields.io/badge/data-Scryfall-orange">
</p>


<p align="center">
  <b>Une application web PHP MVC pour gérer une collection de cartes Magic: The Gathering,<br>
  affichée dans un classeur 3D posé sur une table de taverne.</b>
</p>

<p align="center">
  <a href="#captures">Captures</a> ·
  <a href="#fonctionnalités">Fonctionnalités</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#tests">Tests</a> ·
  <a href="#structure-du-projet">Structure</a> ·
  <a href="#easter-eggs">Easter eggs</a> ·
  <a href="#licences-et-crédits">Licences</a>
</p>

Réalisée avec Composer, Twig, PDO et PHPUnit. Le classeur s'ouvre, ses pages se tournent, et chaque carte peut être sortie de sa pochette, retournée et agrandie. On peut chercher et trier les cartes, les importer depuis Scryfall et consulter des statistiques sur la collection.

## Captures

<table align="center">
  <tr>
    <td align="center"><img src="docs/screenshots/table.png" alt="La table de taverne et le classeur fermé"><br><sub>La table de taverne et le classeur fermé</sub></td>
    <td align="center"><img src="docs/screenshots/binder.png" alt="Le classeur ouvert avec la recherche et les boutons de tri"><br><sub>Le classeur ouvert, avec recherche et tri</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/zoom.png" alt="Une carte agrandie avec les symboles de mana"><br><sub>Une carte agrandie, avec les symboles de mana</sub></td>
    <td align="center"><img src="docs/screenshots/stats.png" alt="Les statistiques sur la dernière page du classeur"><br><sub>Les statistiques sur la dernière page</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/login.png" alt="La page de connexion animée"><br><sub>La page de connexion animée</sub></td>
    <td align="center"><img src="docs/screenshots/add-extension.png" alt="Le formulaire d'ajout d'une extension"><br><sub>Ajout d'une extension</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/add-card.png" alt="Le formulaire d'ajout d'une carte, rempli depuis un lien Gatherer" width="380"><br>
  <sub>Ajout d'une carte, rempli depuis un lien Gatherer</sub>
</p>

## Fonctionnalités

### Le classeur

- **Classeur 3D** : il s'ouvre, les pages se tournent (9 cartes par page), les cartes sortent de leur pochette, et le dos de la carte reste visible derrière une carte soulevée.
- **Zoom sur une carte** : vue en grand avec ses détails, et un bouton pour retourner les **cartes à deux faces**.
- **Symboles de mana** : un bouton remplace le texte `{T}`, `{2}{U}` par les vraies icônes de la [police Mana](https://mana.andrewgioia.com) (coût, texte de règles et texte d'ambiance). Le texte simple est l'affichage par défaut et le choix est mémorisé.
- **Recherche** : un champ gravé sur l'intérieur de la couverture filtre les cartes par nom pendant la frappe (accents et majuscules ignorés).
- **Tri** : des boutons gravés sous le logo classent les cartes par ordre d'ajout, nom, rareté, extension, coût de mana ou couleur. Les couleurs suivent l'ordre habituel (blanc, bleu, noir, rouge, vert), puis les paires de deux couleurs, puis trois couleurs ou plus, puis les incolores. Le tri fonctionne avec la recherche.
- **Statistiques** : la dernière page du classeur affiche le nombre de cartes et d'extensions, et des barres pour les raretés, les couleurs et les types principaux.
- **Chargement progressif** : seules les images des pages proches de celle qu'on lit sont chargées, pour qu'une grosse collection reste fluide.

### Gérer la collection

- **Ajouter, modifier et supprimer** des cartes. Supprimer une carte la fait brûler dans le classeur, sans quitter la page.
- **Import depuis Scryfall** : dans le formulaire d'ajout, colle un lien Gatherer ou tape un nom de carte et le formulaire se remplit tout seul (nom, coût, types, texte, rareté, illustrateur, extension, image). Les raretés Special et Bonus et les noms alternatifs sont gérés.
- **Extensions** : elles ont leur propre table et se choisissent dans une liste. Si une carte importée appartient à une extension qui n'existe pas encore, un lien ouvre la page « Ajouter une extension » déjà remplie. Les codes d'extension viennent de [Keyrune](https://keyrune.andrewgioia.com/).
- **Logs** : chaque création, modification et suppression en base est enregistrée (réussite ou échec), ainsi que les erreurs serveur. Les logs sont écrits dans des fichiers mensuels dans `logs/` (`MTG_MM_YYYY.log`, ignorés par Git) et se lisent sur la page « Logs », mois par mois.

### L'ambiance

- La page de connexion est encore en construction (il n'y a pas de vraie authentification) : elle affiche une scène 3D animée avec des chats au travail.
- Une table de taverne avec une chope, une bouteille, un tonneau, des dés, des pièces et une bougie, et quelques secrets (voir [Easter eggs](#easter-eggs)).

## Prérequis

- PHP 8.6+ (avec les extensions `pdo_mysql` et `openssl` activées)
- Composer
- MariaDB ou MySQL
- Un navigateur récent avec WebGL (Chrome, Edge, Firefox)

## Installation

1. Installe les dépendances :

   ```
   composer install
   ```

2. Crée les fichiers de configuration à partir de l'exemple :

   ```
   copy config\dev_sample.ini config\dev.ini
   copy config\dev_sample.ini config\tests.ini
   ```

   (Sous Linux ou macOS, utilise `cp config/dev_sample.ini config/dev.ini` et la même chose pour `tests.ini`.)

   Modifie ensuite les deux fichiers avec les réglages de ta base de données. Ils sont ignorés par Git et ne doivent jamais être commités.

3. Importe `dump-sql/init.sql` dans ta base de développement. Il crée les tables et ajoute quelques extensions et cartes d'exemple (dont une carte à deux faces). Pour la base de test (`mtg_collection_test`, utilisée par `config/tests.ini`), sélectionne-la d'abord et lance le même script **sans ses deux premières lignes** (`CREATE DATABASE` et `USE`), sinon il réinitialiserait `mtg_collection`.

4. Les images sont dans `public/img/` :
   - `logo.png` : le logo (PNG transparent)
   - `card-back.png` : le dos d'une carte
   - `doom-splash.png` : l'image affichée sur la console
   - `bottle-note.png` (facultatif) : l'image affichée sur le parchemin trouvé dans la bouteille

   Tu peux les remplacer par les tiennes en gardant les mêmes noms.

5. Lance le serveur local :

   ```
   php -S localhost:8000
   ```

   Puis ouvre http://localhost:8000

> Les images des cartes sont chargées depuis Scryfall et Gatherer : il faut une connexion internet pour les voir.

## Tests

```
php vendor/bin/phpunit tests
```

Les tests utilisent la base `mtg_collection_test` : importe d'abord `dump-sql/init.sql` dedans (voir l'étape 3 ci-dessus).

## Structure du projet

| Dossier / fichier | Rôle |
| --- | --- |
| `config/` | Configuration (réglages de la base selon le mode) |
| `models/` | Entités (`Card`, `Extension`), DAO de base, `CardDAO` et `ExtensionDAO` |
| `services/` | Logique métier : `CardService` et `ExtensionService` construisent des objets complets, `LogService` écrit et lit les logs |
| `controllers/` | Contrôleurs qui préparent les données pour les vues, et le routeur (`Router/`) avec une classe de route par page |
| `exceptions/` | Exceptions personnalisées |
| `helpers/` | Utilitaires (génération d'UUID, `Message` affiché après une action) |
| `views/` | Templates Twig |
| `public/css/` | Feuilles de style (style principal et police Mana) |
| `public/js/` | Scène 3D (three.js), pages du classeur (`reader.js`), statistiques (`stats.js`), zoom sur une carte (`binder.js`), import Scryfall, objets cliquables |
| `public/models/` | Modèles 3D (.glb) |
| `public/fonts/` | Police Mana |
| `public/doom/` | Moteur Doom et jeu shareware pour la console |
| `public/img/` | Logo, dos de carte et images |
| `dump-sql/` | Dump de la base de données |
| `logs/` | Fichiers de logs mensuels (créés automatiquement, ignorés par Git) |
| `tests/` | Tests PHPUnit |
| `img.php` | Relais d'images, limité à Gatherer et Scryfall |

## Easter eggs

La table de la taverne est interactive : clique sur la chope, la bouteille, le tonneau, les dés et les pièces, et méfie-toi des chats. Un code Konami (haut, haut, bas, bas, gauche, droite, gauche, droite, B, A) fait tomber une console portable sur la table, et tu peux y jouer à **Doom** (flèches pour bouger, Ctrl pour tirer, Espace pour ouvrir, Maj pour courir).

## Licences et crédits

Projet étudiant sans but commercial, réalisé à des fins pédagogiques.

- Magic: The Gathering, son logo, le dos des cartes et les symboles de mana sont des marques et la propriété de Wizards of the Coast. Les images et données des cartes viennent de [Gatherer](https://gatherer.wizards.com) et de l'[API Scryfall](https://scryfall.com/docs/api).
- [three.js](https://threejs.org) : licence MIT.
- [Police Mana](https://mana.andrewgioia.com) d'Andrew Gioia : police sous licence SIL OFL 1.1, CSS sous licence MIT. [Keyrune](https://keyrune.andrewgioia.com/) : symboles d'extensions, même auteur.
- [doom-ts](https://github.com/reinbert/doom-ts) : portage TypeScript du code source de Doom publié par id Software, licence GPL-3.0 (`public/doom/LICENSE-doom-ts-GPL3.txt`). `doom1.wad` est la version shareware de Doom, que id Software autorise à copier librement. DOOM est une marque de id Software / ZeniMax Media.
- Si tu es titulaire de droits et que tu veux qu'une image soit retirée, ouvre une issue et elle sera retirée.
