<?php

namespace models;

use config\Config;
use PDO;
use PDOStatement;

/**
 * Classe de base des DAO : gère la connexion PDO et l'exécution des requêtes.
 */
abstract class BasePDODAO
{
    private ?PDO $db = null;

    /**
     * Exécute une requête SQL, préparée si des paramètres sont fournis.
     * @param array<int, mixed>|null $params valeurs qui remplacent les "?" de la requête
     * @throws \PDOException si la requête échoue
     */
    protected function execRequest(string $sql, ?array $params = null): PDOStatement
    {
        if ($params === null) {
            return $this->getDB()->query($sql);
        }
        $stmt = $this->getDB()->prepare($sql);
        $stmt->execute($params);
        return $stmt;
    }

    /**
     * Crée la connexion PDO au premier appel, puis la réutilise.
     */
    private function getDB(): PDO
    {
        if ($this->db === null) {
            $this->db = new PDO(
                Config::get('dsn'),
                Config::get('user'),
                Config::get('pass'),
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                ]
            );
        }
        return $this->db;
    }
}