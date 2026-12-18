<?php

namespace controllers\Router;

use Exception;

/**
 * Une route sait quoi faire pour une action de l'adresse (index.php?action=...).
 * Chaque route fille appelle le bon contrôleur.
 */
abstract class Route
{
    protected string $name;

    public function __construct(string $name)
    {
        $this->name = $name;
    }

    /**
     * Appelle get() ou post() selon la méthode de la requête.
     *
     * @param array<string, mixed> $params paramètres de l'adresse (GET) ou du formulaire (POST)
     */
    public function action(array $params = [], string $method = 'GET'): void
    {
        if ($method === 'POST') {
            $this->post($params);
        } else {
            $this->get($params);
        }
    }

    /**
     * Récupère un paramètre, ou lève une exception s'il manque.
     *
     * @param array<string, mixed> $array
     * @throws Exception
     */
    protected function getParam(array $array, string $paramName, bool $canBeEmpty = true): mixed
    {
        if (!isset($array[$paramName])) {
            throw new Exception("Paramètre '$paramName' absent");
        }
        if (!$canBeEmpty && empty($array[$paramName])) {
            throw new Exception("Paramètre '$paramName' vide");
        }
        return $array[$paramName];
    }

    /** @param array<string, mixed> $params */
    abstract public function get(array $params = []): void;

    /** @param array<string, mixed> $params */
    abstract public function post(array $params = []): void;
}