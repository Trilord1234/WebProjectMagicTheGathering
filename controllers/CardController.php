<?php

namespace controllers;

use exceptions\CardNotFoundException;
use services\CardService;
use Twig\Environment;

class CardController
{
    private Environment $templates;
    private CardService $cardService;
    private MainController $mainController;

    public function __construct(Environment $templates)
    {
        $this->templates = $templates;
        $this->cardService = new CardService();
        $this->mainController = new MainController($templates);
    }

    /**
     * Affiche le formulaire d'ajout d'une carte.
     * Le message sert à afficher une erreur au-dessus du formulaire.
     */
    public function displayAddCard(?string $message = null): void
    {
        echo $this->templates->render('add-card.twig', [
            'title' => 'Ajouter une carte',
            'card' => null,
            'message' => $message,
        ]);
    }

    /**
     * Affiche le formulaire rempli avec les infos de la carte à modifier.
     */
    public function displayEditCard(string $id): void
    {
        try {
            $card = $this->cardService->getByID($id);
        } catch (CardNotFoundException $e) {
            $this->displayAddCard('Carte introuvable.');
            return;
        }

        echo $this->templates->render('add-card.twig', [
            'title' => 'Modifier une carte',
            'card' => $card,
            'message' => null,
        ]);
    }

    /**
     * Ajoute la carte puis affiche l'accueil avec un message.
     */
    public function addCard(array $data): void
    {
        $created = $this->cardService->addCard($data);
        $message = $created ? 'La carte a bien été ajoutée.' : "La carte n'a pas pu être ajoutée.";
        $this->mainController->index($message);
    }

    /**
     * Supprime la carte puis affiche l'accueil avec un message.
     * Sans id, rien n'est supprimé et le message l'indique.
     */
    public function deleteCardAndIndex(?string $id = null): void
    {
        if ($id === null) {
            $message = "Aucune carte à supprimer.";
        } else {
            $deleted = $this->cardService->deleteCard($id);
            $message = $deleted ? 'La carte a bien été supprimée.' : "La carte n'a pas pu être supprimée.";
        }
        $this->mainController->index($message);
    }

    /**
     * Modifie la carte puis affiche l'accueil avec un message.
     */
    public function editCardAndIndex(array $data): void
    {
        try {
            $this->cardService->editCard($data);
            $message = 'La carte a bien été modifiée.';
        } catch (CardNotFoundException $e) {
            $message = 'Carte introuvable.';
        }
        $this->mainController->index($message);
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