CREATE DATABASE IF NOT EXISTS `mtg_collection` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `mtg_collection`;
SET NAMES utf8mb4;

DROP TABLE IF EXISTS `card`;
DROP TABLE IF EXISTS `extensions`;

CREATE TABLE `extensions` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `code` VARCHAR(20) NOT NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `card` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `cost` VARCHAR(100) NOT NULL,
    `types` VARCHAR(255) NOT NULL,
    `flavortext` TEXT NULL,
    `textbox` TEXT NULL,
    `rarity` VARCHAR(50) NOT NULL,
    `power` INT NULL,
    `toughness` INT NULL,
    `extension` INT NOT NULL,
    `illustrator` VARCHAR(150) NULL,
    `url_img` VARCHAR(500) NOT NULL,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_card_extension` FOREIGN KEY (`extension`) REFERENCES `extensions` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `extensions` (`id`, `name`, `code`) VALUES
(1, 'Unglued', 'ugl'),
(2, 'Marvel''s Spider-Man', 'spm'),
(3, 'Secret Lair Drop', 'sld'),
(4, 'Tenth Edition', '10e'),
(5, 'Magic 2010', 'm10'),
(6, 'Zendikar Rising', 'znr'),
(7, 'Vintage Masters', 'vma');

INSERT INTO `card` (
    `id`,
    `name`,
    `cost`,
    `types`,
    `flavortext`,
    `textbox`,
    `rarity`,
    `power`,
    `toughness`,
    `extension`,
    `illustrator`,
    `url_img`
    
) VALUES
(
    '01a25580-bd6f-7ec4-88f7-8b1868b38489',
    'The Cheese Stands Alone',
    '{4}{W}{W}',
    'Enchantment',
    'The meat, on the other hand, has frequent visitors.',
    'When you control no permanents other than this enchantment and have no cards in hand, you win the game.',
    'Rare',
    NULL,
    NULL,
    1,
    'Randy Elliott',
    'https://gatherer-static.wizards.com/Cards/medium/2BB7E5C60CB831ADF56D46F2C0BA1B5BCF96A7B25DD667A343689563591E1484.webp'
),
(
    '01a25580-bd82-7fab-8979-8ce8cf0b2831',
    'Guy in the Chair',
    '{2}{G}',
    'Creature — Human Advisor',
    '"Heads up, Miles. There''s a disturbance over on Fifth you might want to check out."',
    '{T}: Add one mana of any color. Web Support — {2}{G}, {T}: Put a +1/+1 counter on target Spider. Activate only as a sorcery.',
    'Common',
    2,
    3,
    2,
    'Zoltan Boros',
    'https://gatherer-static.wizards.com/Cards/medium/A0E86EEAD0CB5E38FD88855176CF70DEC6AB915F62DDA7B3380C84ACC27CE8D4.webp'
),
(
    '669af370-01ec-437d-a0ed-d663250c10cc',
    'Skyclave Basilica',
    '',
    'Land',
    '"As points of no return go, it is quite epic." —Aelah, expedition cleric',
    'This land enters tapped.
{T}: Add {W}.',
    'Uncommon',
    NULL,
    NULL,
    6,
    'Johannes Voss',
    'https://cards.scryfall.io/normal/back/0/1/014027c4-7f9d-4096-b308-ea4be574c0d4.jpg?1783929412'
),
(
    '51159ca4-7727-415b-8f09-e8515f832f3e',
    'Black Lotus',
    '{0}',
    'Artifact',
    NULL,
    '{T}, Sacrifice this artifact: Add three mana of any one color.',
    'Bonus',
    NULL,
    NULL,
    7,
    'Chris Rahn',
    'https://cards.scryfall.io/normal/front/b/d/bd8fa327-dd41-4737-8f19-2cf5eb1f7cdd.jpg?1783939332'
),
(
    'cbc08491-5cf3-478f-ade2-a3f586f23bc7',
    'Elspeth Tirel (Miku, Divine Diva)',
    '{3}{W}{W}',
    'Legendary Planeswalker - Elspeth',
    NULL,
    '+2: You gain 1 life for each creature you control.
−2: Create three 1/1 white Soldier creature tokens.
−5: Destroy all other permanents except for lands and tokens.',
    'Mythic',
    NULL,
    NULL,
    3,
    '風間雷太/RAITA KAZAMA',
    'https://cards.scryfall.io/normal/front/9/5/95d3a061-03b4-4004-8a6c-4374513de17a.jpg?1783909223'
);
