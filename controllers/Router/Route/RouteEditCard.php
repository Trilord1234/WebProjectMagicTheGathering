<?php

namespace controllers\Router\Route;

use controllers\CardController;
use controllers\Router\Route;

class RouteEditCard extends Route
{
    private CardController $controller;

    public function __construct(string $name, CardController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        $id = (string) $this->getParam($params, 'id', false);
        $this->controller->displayAddCard($id);
    }

    public function post(array $params = []): void
    {
    }
}