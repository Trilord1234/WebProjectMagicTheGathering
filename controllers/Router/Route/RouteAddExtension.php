<?php

namespace controllers\Router\Route;

use controllers\CardController;
use controllers\Router\Route;

class RouteAddExtension extends Route
{
    private CardController $controller;

    public function __construct(string $name, CardController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        $this->controller->displayAddExtension();
    }

    public function post(array $params = []): void
    {
        // Le traitement du formulaire sera fait dans la partie CRUD.
    }
}