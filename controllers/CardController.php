<?php

namespace controllers;

use Twig\Environment;

class CardController
{
    private Environment $templates;

    public function __construct(Environment $templates)
    {
        $this->templates = $templates;
    }

    /**
     * Affiche le formulaire d'ajout d'une carte.
     */
    public function displayAddCard(): void
    {
        echo $this->templates->render('add-card.twig', [
            'title' => 'Ajouter une carte',
        ]);
    }
    
    /**
     * Affiche le formulaire d'ajout d'une extension.
     */
    public function displayAddExtension(): void
    {
        echo $this->templates->render('add-extension.twig', [
            'title' => 'Ajouter une extension',
        ]);
    }
}