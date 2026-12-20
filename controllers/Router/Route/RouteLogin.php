<?php

namespace controllers\Router\Route;

use controllers\MainController;
use controllers\Router\Route;

/**
 * Route "login" : affiche la page de connexion.
 */
class RouteLogin extends Route
{
    private MainController $controller;

    public function __construct(string $name, MainController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        $this->controller->displayLogin();
    }

    public function post(array $params = []): void
    {
    }
}