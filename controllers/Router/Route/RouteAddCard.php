<?php

namespace controllers\Router\Route;

use controllers\CardController;
use controllers\Router\Route;

class RouteAddCard extends Route
{
    private CardController $controller;

    public function __construct(string $name, CardController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        $this->controller->displayAddCard();
    }

    public function post(array $params = []): void
    {
        // L'enregistrement en base sera fait dans la partie CRUD.
        // Pour l'instant, on réaffiche simplement le formulaire.
        $this->controller->displayAddCard();
    }
}