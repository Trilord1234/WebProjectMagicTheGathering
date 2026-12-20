<?php

namespace config;

use Exception;

class Config
{
    private static ?array $param = null;
    private static ConfigMode $mode = ConfigMode::DEBUGMODE;

    /**
     * Returns the value of a configuration parameter
     * @throws Exception
     */
    public static function get(string $nom, ?string $valeurParDefaut = null): ?string
    {
        return self::getParameter()[$nom] ?? $valeurParDefaut;
    }

    /**
     * Returns the array of parameters, loading it if needed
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
                throw new Exception("No configuration file found");
            }
            self::$param = parse_ini_file($cheminFichier);
        }
        return self::$param;
    }

    /**
     * Changes the configuration mode and resets the parameters
     */
    public static function setMode(ConfigMode $mode): void
    {
        self::$mode = $mode;
        self::$param = null;
    }
}