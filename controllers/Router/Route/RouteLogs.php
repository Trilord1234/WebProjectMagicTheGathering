<?php

namespace controllers\Router\Route;

use controllers\MainController;
use controllers\Router\Route;

/**
 * Route "logs" : affiche les logs du mois choisi dans l'adresse (le plus récent par défaut).
 */
class RouteLogs extends Route
{
    private MainController $controller;

    public function __construct(string $name, MainController $controller)
    {
        parent::__construct($name);
        $this->controller = $controller;
    }

    public function get(array $params = []): void
    {
        $month = intval($params['month'] ?? 0);
        $year = intval($params['year'] ?? 0);

        // Mois ou année invalides : on laisse le contrôleur choisir le log le plus récent
        if ($month < 1 || $month > 12 || $year < 2000) {
            $this->controller->displayLogs();
            return;
        }

        $this->controller->displayLogs($month, $year);
    }

    public function post(array $params = []): void
    {
    }
}