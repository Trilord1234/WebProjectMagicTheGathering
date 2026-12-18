<?php

namespace config;

use Exception;

class Config
{
    private static ?array $param = null;
    private static ConfigMode $mode = ConfigMode::DEBUGMODE;

    /**
     * Renvoie la valeur d'un paramètre de configuration
     * @throws Exception
     */
    public static function get(string $nom, ?string $valeurParDefaut = null): ?string
    {
        return self::getParameter()[$nom] ?? $valeurParDefaut;
    }

    /**
     * Renvoie le tableau des paramètres en le chargeant au besoin
     * @throws Exception
     */
    private static function getParameter(): array
    {
        if (self::$param === null) {
            $cheminFichier = match (self::$mode) {
                ConfigMode::DEBUGMODE => __DIR__ . '/dev.ini',
                ConfigMode::PRODMODE => __DIR__ . '/prod.ini',
                ConfigMode::TESTMODE => __DIR__ . '/tests.ini',
            };

            if (!file_exists($cheminFichier)) {
                throw new Exception("Aucun fichier de configuration trouvé");
            }
            self::$param = parse_ini_file($cheminFichier);
        }
        return self::$param;
    }

    /**
     * Change le mode de configuration et réinitialise les paramètres
     */
    public static function setMode(ConfigMode $mode): void
    {
        self::$mode = $mode;
        self::$param = null;
    }
}