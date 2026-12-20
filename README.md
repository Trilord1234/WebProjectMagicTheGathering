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
  <b>A PHP MVC web application to manage a Magic: The Gathering card collection,<br>
  displayed as a 3D card binder on a tavern table.</b>
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#tests">Tests</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#easter-eggs">Easter eggs</a> ·
  <a href="#licenses-and-credits">Licenses</a>
</p>

Built with Composer, Twig, PDO and PHPUnit. The binder opens, its pages turn, and each card can be pulled out, flipped and enlarged. Cards can be searched, sorted, imported from Scryfall and counted in a statistics page.

## Screenshots

<table align="center">
  <tr>
    <td align="center"><img src="docs/screenshots/table.png" alt="The tavern table and the closed binder"><br><sub>The tavern table and the closed binder</sub></td>
    <td align="center"><img src="docs/screenshots/binder.png" alt="The open binder with the search field and the sort buttons"><br><sub>The open binder, with search and sort</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/zoom.png" alt="A card enlarged, with the mana symbols"><br><sub>A card enlarged, with the mana symbols</sub></td>
    <td align="center"><img src="docs/screenshots/stats.png" alt="The statistics on the last page of the binder"><br><sub>The statistics on the last page</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/login.png" alt="The animated login page"><br><sub>The animated login page</sub></td>
    <td align="center"><img src="docs/screenshots/add-extension.png" alt="The form to add an extension"><br><sub>Adding an extension</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/add-card.png" alt="The form to add a card, filled from a Gatherer link" width="380"><br>
  <sub>Adding a card, filled from a Gatherer link</sub>
</p>

## Features

### The binder

- **3D binder**: it opens, pages turn (9 cards per page), cards are pulled out of their pocket, and the back of the card is visible behind a lifted card.
- **Zoom on a card**: full-size view with its details, and a button to flip **double-faced cards** to their other side.
- **Mana symbols**: a button switches the text `{T}`, `{2}{U}` to the real icons of the [Mana font](https://mana.andrewgioia.com) (cost, rules text and flavor text). Plain text is the default and the choice is remembered.
- **Search**: an engraved field on the inside cover filters the cards by name while you type (accents and capital letters are ignored).
- **Sort**: engraved buttons under the logo order the cards by order of addition, name, rarity, extension, mana cost or color. Colors follow the usual order (white, blue, black, red, green), then the two-color pairs, then three colors or more, then colorless. The sort works together with the search.
- **Statistics**: the last page of the binder shows the number of cards and extensions, and bars for rarities, colors and main card types.
- **Lazy loading**: only the images of the pages near the one being read are loaded, so a big collection stays smooth.

### Managing the collection

- **Add, edit and delete** cards. Deleting a card burns it in the binder, without leaving the page.
- **Import from Scryfall**: in the add form, paste a Gatherer link or type a card name and the form is filled automatically (name, cost, types, text, rarity, illustrator, extension, image). Special and Bonus rarities and alternative names are supported.
- **Extensions** are stored in their own table and chosen from a list. If an imported card belongs to an extension that does not exist yet, a link opens the "add an extension" page already filled in. Extension codes come from [Keyrune](https://keyrune.andrewgioia.com/).
- **Logs**: every creation, modification and deletion in the database is logged (success or failure), as well as server errors. Logs are written in monthly files in `logs/` (`MTG_MM_YYYY.log`, ignored by Git) and can be read on the "Logs" page, month by month.

### The atmosphere

- The login page is still under construction (there is no real authentication yet): it shows an animated 3D scene with cats at work.
- A tavern table with a mug, a bottle, a barrel, dice, coins and a candle, and a few secrets (see [Easter eggs](#easter-eggs)).

## Requirements

- PHP 8.6+ (with the `pdo_mysql` and `openssl` extensions enabled)
- Composer
- MariaDB or MySQL
- A recent browser with WebGL (Chrome, Edge, Firefox)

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

   (On Linux or macOS, use `cp config/dev_sample.ini config/dev.ini` and the same for `tests.ini`.)

   Then edit both files with your database settings. They are ignored by Git and must never be committed.

3. Import `dump-sql/init.sql` into your development database. It creates the tables and adds a few extensions and example cards (including a double-faced card). For the test database (`mtg_collection_test`, used by `config/tests.ini`), select it first and run the same script **without its first two lines** (`CREATE DATABASE` and `USE`), otherwise it would reset `mtg_collection` instead.

4. The images are in `public/img/`:
   - `logo.png`: the logo (transparent PNG)
   - `card-back.png`: the back of a card
   - `doom-splash.png`: the picture shown on the console
   - `bottle-note.png` (optional): the picture shown on the scroll found in the bottle

   You can replace them with your own images using the same names.

5. Start the local server:

   ```
   php -S localhost:8000
   ```

   Then open http://localhost:8000

> The card images are loaded from Scryfall and Gatherer, so an internet connection is needed to see them.

## Tests

```
php vendor/bin/phpunit tests
```

The tests use the `mtg_collection_test` database, so import `dump-sql/init.sql` into it first (see step 3 above).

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
| `public/css/` | Stylesheets (main style and Mana font) |
| `public/js/` | 3D scene (three.js), binder pages (`reader.js`), statistics (`stats.js`), card zoom (`binder.js`), Scryfall import, clickable props |
| `public/models/` | 3D models (.glb) |
| `public/fonts/` | Mana font |
| `public/doom/` | Doom engine and shareware game for the console |
| `public/img/` | Logo, card back and pictures |
| `dump-sql/` | Database dump |
| `logs/` | Monthly log files (created automatically, ignored by Git) |
| `tests/` | PHPUnit tests |
| `img.php` | Image relay, limited to Gatherer and Scryfall |

## Easter eggs

The tavern table is interactive: click the mug, the bottle, the barrel, the dice and the coins, and watch out for the cats. A Konami code (up, up, down, down, left, right, left, right, B, A) makes a handheld console fall on the table, and you can play **Doom** on it (arrows to move, Ctrl to shoot, Space to open, Shift to run).

## Licenses and credits

This is a student project with no commercial purpose, made for educational use.

- Magic: The Gathering, its logo, the card back and the mana symbols are trademarks and property of Wizards of the Coast. Card images and data come from [Gatherer](https://gatherer.wizards.com) and the [Scryfall API](https://scryfall.com/docs/api).
- [three.js](https://threejs.org): MIT license.
- [Mana font](https://mana.andrewgioia.com) by Andrew Gioia: font under SIL OFL 1.1, CSS under MIT. [Keyrune](https://keyrune.andrewgioia.com/): extension symbols, same author.
- [doom-ts](https://github.com/reinbert/doom-ts): TypeScript port of the Doom source code released by id Software, GPL-3.0 license (`public/doom/LICENSE-doom-ts-GPL3.txt`). `doom1.wad` is the shareware version of Doom, which id Software allows to copy freely. DOOM is a trademark of id Software / ZeniMax Media.
- If you are a rights holder and want an image removed, open an issue and it will be removed.
