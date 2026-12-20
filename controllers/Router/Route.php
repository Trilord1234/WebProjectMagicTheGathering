<?php

namespace controllers\Router;

use Exception;

/**
 * A route knows what to do for an action of the address (index.php?action=...).
 * Each child route calls the right controller.
 */
abstract class Route
{
    protected string $name;

    public function __construct(string $name)
    {
        $this->name = $name;
    }

    /**
     * Calls get() or post() depending on the request method.
     *
     * @param array<string, mixed> $params parameters of the address (GET) or of the form (POST)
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
     * Gets a parameter, or throws an exception if it is missing.
     *
     * @param array<string, mixed> $array
     * @throws Exception
     */
    protected function getParam(array $array, string $paramName, bool $canBeEmpty = true): mixed
    {
        if (!isset($array[$paramName])) {
            throw new Exception("Parameter '$paramName' is missing");
        }
        if (!$canBeEmpty && empty($array[$paramName])) {
            throw new Exception("Parameter '$paramName' is empty");
        }
        return $array[$paramName];
    }

    /** @param array<string, mixed> $params */
    abstract public function get(array $params = []): void;

    /** @param array<string, mixed> $params */
    abstract public function post(array $params = []): void;
}