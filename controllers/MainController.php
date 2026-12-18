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

    public function index(): void
    {
        echo $this->templates->render('home.twig', [
            'username' => 'Trilord',
            'title' => 'MagicTheGathering',
            'cards' => $this->cardService->getAll(),
        ]);
    }
}