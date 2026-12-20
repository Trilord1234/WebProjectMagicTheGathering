<?php

namespace controllers\Router\Route;

use controllers\MainController;
use controllers\Router\Route;

/**
 * Route "logs" : shows the logs of the month chosen in the address (the most recent one by default).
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

        // Invalid month or year: the controller chooses the most recent log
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