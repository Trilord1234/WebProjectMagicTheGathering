<?php

namespace controllers\Router\Route;

use Exception;
use controllers\CardController;
use controllers\Router\Route;

/**
 * Route "add-card-extension" : affiche le formulaire d'ajout (GET) et enregistre l'extension (POST).
 */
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
        // Le site de l'import peut proposer le formulaire déjà rempli (?name=...&code=...)
        $name = isset($params['name']) && is_string($params['name']) ? $params['name'] : '';
        $code = isset($params['code']) && is_string($params['code']) ? $params['code'] : '';
        $this->controller->displayAddExtension(null, $name, $code);
    }

    public function post(array $params = []): void
    {
        try {
            $data = [
                'name' => $this->getParam($params, 'name', false),
                // Les codes Keyrune s'écrivent en minuscules (ex. "khm")
                'code' => strtolower($this->getParam($params, 'code', false)),
            ];
        } catch (Exception $e) {
            $this->controller->displayAddExtension('Le formulaire est incomplet.');
            return;
        }

        $this->controller->addExtension($data);
    }
}