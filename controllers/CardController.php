<?php

namespace controllers;

use exceptions\ExtensionNotFoundException;
use services\ExtensionService;
use helpers\Message;
use exceptions\CardNotFoundException;
use services\CardService;
use Twig\Environment;

/**
 * Contrôleur des cartes et des extensions : formulaires, ajout, modification et suppression.
 */
class CardController
{
    private Environment $templates;
    private CardService $cardService;
    private ExtensionService $extensionService;
    private MainController $mainController;

    public function __construct(Environment $templates)
    {
        $this->templates = $templates;
        $this->cardService = new CardService();
        $this->extensionService = new ExtensionService();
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
            'extensions' => $this->extensionService->getAll(),
            'message' => $message,
        ]);
    }

    /**
     * Affiche le formulaire rempli avec les infos de la carte à modifier.
     * Le message sert à afficher une erreur au-dessus du formulaire.
     */
    public function displayEditCard(string $id, ?string $message = null): void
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
            'extensions' => $this->extensionService->getAll(),
            'message' => $message,
        ]);
    }

    /**
     * Ajoute la carte puis affiche l'accueil avec un message.
     * @param array<string, mixed> $data
     */
    public function addCard(array $data): void
    {
        $created = $this->cardService->addCard($data);
        $message = $created
            ? new Message('La carte a bien été ajoutée.', Message::COLOR_SUCCESS, 'Succès')
            : new Message("La carte n'a pas pu être ajoutée.", Message::COLOR_ERROR, 'Erreur');
        $this->mainController->index($message);
    }

    /**
     * Supprime la carte puis affiche l'accueil avec un message.
     * Sans id, rien n'est supprimé et le message l'indique.
     * @param array<string, mixed> $data
     */
    public function deleteCardAndIndex(?string $id = null): void
    {
        if ($id === null) {
            $message = new Message('Aucune carte à supprimer.', Message::COLOR_ERROR, 'Erreur');
        } elseif ($this->cardService->deleteCard($id)) {
            $message = new Message('La carte a bien été supprimée.', Message::COLOR_SUCCESS, 'Succès');
        } else {
            $message = new Message("La carte n'a pas pu être supprimée.", Message::COLOR_ERROR, 'Erreur');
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
            $message = new Message('La carte a bien été modifiée.', Message::COLOR_SUCCESS, 'Succès');
        } catch (CardNotFoundException $e) {
            $message = new Message('Carte introuvable.', Message::COLOR_ERROR, 'Erreur');
        } catch (ExtensionNotFoundException $e) {
            $message = new Message("L'extension choisie n'existe pas.", Message::COLOR_ERROR, 'Erreur');
        }
        $this->mainController->index($message);
    }

    /**
     * Affiche le formulaire d'ajout d'une extension.
     * Le message sert à afficher une erreur au-dessus du formulaire ;
     * le nom et le code (facultatifs) pré-remplissent les champs.
     */
    public function displayAddExtension(?string $message = null, string $name = '', string $code = ''): void
    {
        echo $this->templates->render('add-extension.twig', [
            'title' => 'Ajouter une extension',
            'message' => $message,
            'name' => $name,
            'code' => $code,
        ]);
    }

    /**
     * Ajoute l'extension puis affiche l'accueil avec un message.
     */
    public function addExtension(array $data): void
    {
        $created = $this->extensionService->addExtension($data);
        $message = $created
            ? new Message("L'extension a bien été ajoutée.", Message::COLOR_SUCCESS, 'Succès')
            : new Message("L'extension n'a pas pu être ajoutée.", Message::COLOR_ERROR, 'Erreur');
        $this->mainController->index($message);
    }
}