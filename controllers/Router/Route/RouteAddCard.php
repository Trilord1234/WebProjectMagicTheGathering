<?php

namespace controllers\Router\Route;

use Exception;
use controllers\CardController;
use controllers\Router\Route;

/**
 * Route "add-card" : shows the add form (GET) and saves the card (POST).
 */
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
        try {
            $power = $this->getParam($params, 'power');
            $toughness = $this->getParam($params, 'toughness');

            $data = [
                'name' => $this->getParam($params, 'name', false),
                'cost' => $this->getParam($params, 'cost'),
                'types' => $this->getParam($params, 'types', false),
                'rarity' => $this->getParam($params, 'rarity', false),
                'flavortext' => $this->getParam($params, 'flavortext'),
                'textbox' => $this->getParam($params, 'textbox'),
                // An empty field becomes null, otherwise an integer
                'power' => $power === '' ? null : (int) $power,
                'toughness' => $toughness === '' ? null : (int) $toughness,
                'extension' => intval($this->getParam($params, 'extension', false)),
                'illustrator' => $this->getParam($params, 'illustrator'),
                'url_img' => $this->getParam($params, 'url_img', false),
            ];
        } catch (Exception $e) {
            $this->controller->displayAddCard('The form is incomplete.');
            return;
        }

        $this->controller->addCard($data);
    }
}