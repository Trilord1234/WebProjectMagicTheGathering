<?php

namespace controllers\Router\Route;

use Exception;
use controllers\CardController;
use controllers\Router\Route;

/**
 * Route "add-card-extension" : shows the add form (GET) and saves the extension (POST).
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
        // The import can offer the form already filled in (?name=...&code=...)
        $name = isset($params['name']) && is_string($params['name']) ? $params['name'] : '';
        $code = isset($params['code']) && is_string($params['code']) ? $params['code'] : '';
        $this->controller->displayAddExtension(null, $name, $code);
    }

    public function post(array $params = []): void
    {
        try {
            $data = [
                'name' => $this->getParam($params, 'name', false),
                // Keyrune codes are written in lowercase (e.g. "khm")
                'code' => strtolower($this->getParam($params, 'code', false)),
            ];
        } catch (Exception $e) {
            $this->controller->displayAddExtension('The form is incomplete.');
            return;
        }

        $this->controller->addExtension($data);
    }
}