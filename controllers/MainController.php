<?php

namespace controllers;

use services\CardService;
use Twig\Environment;

class MainController
{
    private Environment $templates;
    private CardService $cardService;

    public function __construct(Environment $templates)
    {
        $this->templates = $templates;
        $this->cardService = new CardService();
    }

    public function index(?string $message = null): void
    {
        echo $this->templates->render('home.twig', [
            'username' => 'Trilord',
            'title' => 'MagicTheGathering',
            'cards' => $this->cardService->getAll(),
            'message' => $message,
        ]);
    }
    
    /**
     * Affiche la page des logs.
     */
    public function displayLogs(): void
    {
        echo $this->templates->render('logs.twig', [
            'title' => 'Logs',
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
}