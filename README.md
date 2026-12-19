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

3. Import the database from `dump-sql/init.sql`.

4. Add your own images in `public/img/`:
   - `logo.png`: the logo (transparent PNG)
   - `card-back.png`: the back of a card
   - `bottle-note.png` (optional): the picture shown on the scroll found in the bottle

5. Start the local server:

   ```
   php -S localhost:8000
   ```

   Then open http://localhost:8000

## Easter eggs

The tavern table is interactive: click the mug, the bottle, the barrel, the dice and the coins. A Konami code (up, up, down, down, left, right, left, right, B, A) makes a handheld console fall on the table.

## Tests

```
vendor/bin/phpunit
```

## Project structure

| Folder / file | Role |
| --- | --- |
| `config/` | Configuration (database settings per mode) |
| `models/` | Card entity, base DAO and Card DAO |
| `services/` | Business logic (`CardService`) |
| `controllers/` | Controllers that prepare the data for the views |
| `exceptions/` | Custom exceptions |
| `helpers/` | Helpers (UUID generation, `Message` shown after an action) |
| `views/` | Twig templates |
| `public/css/` | Stylesheet |
| `public/js/` | 3D scene (three.js), binder pages, clickable props, card zoom |
| `public/models/` | 3D models (.glb) |
| `public/img/` | Logo and card back |
| `dump-sql/` | Database dump |
| `tests/` | PHPUnit tests |
| `img.php` | Image relay, limited to Gatherer and Scryfall |

## Credits

Magic: The Gathering is a trademark of Wizards of the Coast. This is a student project with no commercial purpose. Card images come from Gatherer and Scryfall.