<?php

namespace models;

use config\Config;
use PDO;
use PDOStatement;

/**
 * Base class of the DAOs: handles the PDO connection and the execution of the queries.
 */
abstract class BasePDODAO
{
    private ?PDO $db = null;

    /**
     * Runs an SQL query, prepared if parameters are given.
     * @param array<int, mixed>|null $params values that replace the "?" of the query
     * @throws \PDOException if the query fails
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
     * Creates the PDO connection on the first call, then reuses it.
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