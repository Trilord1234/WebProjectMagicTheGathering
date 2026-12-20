<?php

namespace controllers;

use services\LogService;
use helpers\Message;
use services\CardService;
use Twig\Environment;

/**
 * Controller for the general pages: home, logs, login and errors.
 */
class MainController
{
    private Environment $templates;
    private CardService $cardService;
    private LogService $logService;

    public function __construct(Environment $templates)
    {
        $this->templates = $templates;
        $this->cardService = new CardService();
        $this->logService = new LogService();
    }

    /**
     * Shows the home page with all the cards.
     * The message (result of an action) is shown above the binder.
     */
    public function index(?Message $message = null): void
    {
        echo $this->templates->render('home.twig', [
            'username' => 'Trilord',
            'title' => 'MagicTheGathering',
            'cards' => $this->cardService->getAll(),
            'message' => $message,
        ]);
    }

    /**
     * Shows the logs page: the list of available months and the lines of the chosen month.
     * Without a month or a year, the most recent log is shown.
     */
    public function displayLogs(?int $month = null, ?int $year = null): void
    {
        $availableLogs = $this->logService->getAvailableLogs();

        if ($month === null || $year === null) {
            $month = $availableLogs[0]['month'] ?? null;
            $year = $availableLogs[0]['year'] ?? null;
        }

        $lines = ($month !== null && $year !== null) ? $this->logService->read($month, $year) : [];

        echo $this->templates->render('logs.twig', [
            'title' => 'Logs',
            'availableLogs' => $availableLogs,
            'selectedMonth' => $month,
            'selectedYear' => $year,
            'lines' => $lines,
        ]);
    }

    /**
     * Shows the login page.
     */
    public function displayLogin(): void
    {
        echo $this->templates->render('login.twig', [
            'title' => 'Connexion',
        ]);
    }
    
    /**
     * Shows the error page with the given HTTP code.
     */
    public function displayError(string $message, int $code = 500): void
    {
        http_response_code($code);
        echo $this->templates->render('error.twig', [
            'title' => 'Error ' . $code,
            'code' => $code,
            'message' => $message,
        ]);
    }
}