<?php

namespace controllers\Router\Route;

use controllers\MainController;
use controllers\Router\Route;

class RouteDelCard extends Route
{
    private MainController $controller;

    public function __construct(string $name, MainController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        // La vraie suppression sera faite dans la partie CRUD.
        $this->getParam($params, 'id', false);
        $this->controller->index('La carte a bien été supprimée.');
    }

    public function post(array $params = []): void
    {
    }
}