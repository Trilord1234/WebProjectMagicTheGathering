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
    public function displayAddCard(?string $id = null): void
    {
        echo $this->templates->render('add-card.twig', [
            'title' => $id === null ? 'Ajouter une carte' : 'Modifier une carte',
            'cardId' => $id,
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