<?php

namespace controllers;

use services\LogService;
use helpers\Message;
use services\CardService;
use Twig\Environment;

/**
 * Contrôleur des pages générales : accueil, logs, connexion et erreurs.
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
     * Affiche l'accueil avec toutes les cartes.
     * Le message (résultat d'une action) est affiché au-dessus du classeur.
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
     * Affiche la page des logs : la liste des mois disponibles et les lignes du mois choisi.
     * Sans mois ni année, le log le plus récent est affiché.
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
     * Affiche la page de connexion.
     */
    public function displayLogin(): void
    {
        echo $this->templates->render('login.twig', [
            'title' => 'Connexion',
        ]);
    }
    
    /**
     * Affiche la page d'erreur avec le code HTTP donné.
     */
    public function displayError(string $message, int $code = 500): void
    {
        http_response_code($code);
        echo $this->templates->render('error.twig', [
            'title' => 'Erreur ' . $code,
            'code' => $code,
            'message' => $message,
        ]);
    }
}