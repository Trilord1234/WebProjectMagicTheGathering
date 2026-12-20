# Magic: The Gathering Collection

PHP web application to manage a Magic: The Gathering card collection, built with Composer, Twig, and PHPUnit.

The collection is displayed as a 3D card binder placed on a tavern table. The binder opens, its pages turn, and each card can be pulled out and enlarged.

## Requirements

- PHP 8.6+ (with the `pdo_mysql` and `openssl` extensions enabled)
- Composer
- MariaDB or MySQL

## Installation

1. Install the dependencies:

   ```
   composer install
   ```

2. Create the configuration files from the sample:

   ```
   copy config\dev_sample.ini config\dev.ini
   copy config\dev_sample.ini config\tests.ini
   ```

   Then edit both files with your database settings. They are ignored by Git and must never be committed.

3. Import `dump-sql/init.sql` into your development database. For the test database (`mtg_collection_test`, used by `config/tests.ini`), select it first and run the same script **without its first two lines** (`CREATE DATABASE` and `USE`), otherwise it would reset `mtg_collection` instead.

4. Add your own images in `public/img/`:
   - `logo.png`: the logo (transparent PNG)
   - `card-back.png`: the back of a card
   - `bottle-note.png` (optional): the picture shown on the scroll found in the bottle

5. Start the local server:

   ```
   php -S localhost:8000
   ```

   Then open http://localhost:8000

## Features

- Browse the collection in the 3D binder, zoom on a card, add, edit and delete cards.
- Each card belongs to an extension (set). Extensions are stored in their own table, chosen from a list in the card form, and can be added from the "Ajouter une extension" page. Extension codes come from [Keyrune](https://keyrune.andrewgioia.com/).
- Every creation, modification and deletion in the database is logged (success or failure), as well as server errors. Logs are written in monthly files in `logs/` (`MTG_MM_YYYY.log`, ignored by Git) and can be read on the "Logs" page, month by month.

## Easter eggs

The tavern table is interactive: click the mug, the bottle, the barrel, the dice and the coins. A Konami code (up, up, down, down, left, right, left, right, B, A) makes a handheld console fall on the table.

## Tests

```
php vendor/bin/phpunit tests
```

The tests use the `mtg_collection_test` database, so import `dump-sql/init.sql` into it first.

## Project structure

| Folder / file | Role |
| --- | --- |
| `config/` | Configuration (database settings per mode) |
| `models/` | Entities (`Card`, `Extension`), base DAO, `CardDAO` and `ExtensionDAO` |
| `services/` | Business logic: `CardService` and `ExtensionService` build complete objects, `LogService` writes and reads the logs |
| `controllers/` | Controllers that prepare the data for the views, and the router (`Router/`) with one route class per page |
| `exceptions/` | Custom exceptions |
| `helpers/` | Helpers (UUID generation, `Message` shown after an action) |
| `views/` | Twig templates |
| `public/css/` | Stylesheet |
| `public/js/` | 3D scene (three.js), binder pages, clickable props, card zoom |
| `public/models/` | 3D models (.glb) |
| `public/img/` | Logo and card back |
| `dump-sql/` | Database dump |
| `logs/` | Monthly log files (created automatically, ignored by Git) |
| `tests/` | PHPUnit tests |
| `img.php` | Image relay, limited to Gatherer and Scryfall |

## Credits

Magic: The Gathering is a trademark of Wizards of the Coast. This is a student project with no commercial purpose. Card images come from Gatherer and Scryfall.