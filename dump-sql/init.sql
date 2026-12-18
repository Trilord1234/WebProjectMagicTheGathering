CREATE DATABASE IF NOT EXISTS `mtg_collection` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `mtg_collection`;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `card` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `cost` VARCHAR(100) NOT NULL,
    `types` VARCHAR(255) NOT NULL,
    `flavortext` TEXT NULL,
    `textbox` TEXT NULL,
    `rarity` VARCHAR(50) NOT NULL,
    `power` INT NULL,
    `toughness` INT NULL,
    `extension` VARCHAR(100) NOT NULL,
    `illustrator` VARCHAR(150) NULL,
    `url_img` VARCHAR(500) NOT NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
    'Unglued',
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
    'SPM',
    'Zoltan Boros',
    'https://gatherer-static.wizards.com/Cards/medium/A0E86EEAD0CB5E38FD88855176CF70DEC6AB915F62DDA7B3380C84ACC27CE8D4.webp'
);