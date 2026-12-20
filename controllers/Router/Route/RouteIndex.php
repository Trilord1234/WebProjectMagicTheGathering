<?php

namespace controllers\Router\Route;

use controllers\MainController;
use controllers\Router\Route;

/**
 * Home route: shows the binder and its cards.
 */
class RouteIndex extends Route
{
    private MainController $controller;

    public function __construct(string $name, MainController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        $this->controller->index();
    }

    public function post(array $params = []): void
    {
        $this->controller->index();
    }
}