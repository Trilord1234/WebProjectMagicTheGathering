<?php

namespace controllers;

use Twig\Environment;

class MainController
{
    private Environment $templates;

    public function __construct(Environment $templates)
    {
        $this->templates = $templates;
    }

    public function index(): void
    {
        echo $this->templates->render('home.twig', [
            'username' => 'Trilord',
            'title' => 'MagicTheGathering',
        ]);
    }
}