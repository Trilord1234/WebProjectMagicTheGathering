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
(5, 'Magic 2010', 'm10');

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
);