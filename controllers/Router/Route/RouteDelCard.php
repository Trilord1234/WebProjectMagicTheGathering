<?php

namespace controllers\Router\Route;

use controllers\CardController;
use controllers\Router\Route;
use Exception;

/**
 * Route "del-card" : supprime la carte dont l'id est dans l'adresse.
 */
class RouteDelCard extends Route
{
    private CardController $controller;

    public function __construct(string $name, CardController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        try {
            $id = (string) $this->getParam($params, 'id', false);
        } catch (Exception $e) {
            $this->controller->deleteCardAndIndex();
            return;
        }
        $this->controller->deleteCardAndIndex($id);
    }

    public function post(array $params = []): void
    {
    }
}