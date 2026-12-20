<?php

namespace controllers;

use exceptions\ExtensionNotFoundException;
use services\ExtensionService;
use helpers\Message;
use exceptions\CardNotFoundException;
use services\CardService;
use Twig\Environment;

/**
 * Controller for cards and extensions: forms, adding, editing and deleting.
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
     * Shows the form to add a card.
     * The message is used to show an error above the form.
     */
    public function displayAddCard(?string $message = null): void
    {
        echo $this->templates->render('add-card.twig', [
            'title' => 'Add a card',
            'card' => null,
            'extensions' => $this->extensionService->getAll(),
            'message' => $message,
        ]);
    }

    /**
     * Shows the form filled with the data of the card to edit.
     * The message is used to show an error above the form.
     */
    public function displayEditCard(string $id, ?string $message = null): void
    {
        try {
            $card = $this->cardService->getByID($id);
        } catch (CardNotFoundException $e) {
            $this->displayAddCard('Card not found.');
            return;
        }

        echo $this->templates->render('add-card.twig', [
            'title' => 'Edit a card',
            'card' => $card,
            'extensions' => $this->extensionService->getAll(),
            'message' => $message,
        ]);
    }

    /**
     * Adds the card, then shows the home page with a message.
     * @param array<string, mixed> $data
     */
    public function addCard(array $data): void
    {
        $created = $this->cardService->addCard($data);
        $message = $created
            ? new Message('The card was added.', Message::COLOR_SUCCESS, 'Success')
            : new Message("The card could not be added.", Message::COLOR_ERROR, 'Error');
        $this->mainController->index($message);
    }

    /**
     * Deletes the card, then shows the home page with a message.
     * Without an id, nothing is deleted and the message says so.
     * @param array<string, mixed> $data
     */
    public function deleteCardAndIndex(?string $id = null): void
    {
        if ($id === null) {
            $message = new Message('No card to delete.', Message::COLOR_ERROR, 'Error');
        } elseif ($this->cardService->deleteCard($id)) {
            $message = new Message('The card was deleted.', Message::COLOR_SUCCESS, 'Success');
        } else {
            $message = new Message("The card could not be deleted.", Message::COLOR_ERROR, 'Error');
        }
        $this->mainController->index($message);
    }

    /**
     * Edits the card, then shows the home page with a message.
     */
    public function editCardAndIndex(array $data): void
    {
        try {
            $this->cardService->editCard($data);
            $message = new Message('The card was edited.', Message::COLOR_SUCCESS, 'Success');
        } catch (CardNotFoundException $e) {
            $message = new Message('Card not found.', Message::COLOR_ERROR, 'Error');
        } catch (ExtensionNotFoundException $e) {
            $message = new Message("The chosen extension does not exist.", Message::COLOR_ERROR, 'Error');
        }
        $this->mainController->index($message);
    }

    /**
     * Shows the form to add an extension.
     * The message is used to show an error above the form;
     * the name and the code (both optional) prefill the fields.
     */
    public function displayAddExtension(?string $message = null, string $name = '', string $code = ''): void
    {
        echo $this->templates->render('add-extension.twig', [
            'title' => 'Add an extension',
            'message' => $message,
            'name' => $name,
            'code' => $code,
        ]);
    }

    /**
     * Adds the extension, then shows the home page with a message.
     */
    public function addExtension(array $data): void
    {
        $created = $this->extensionService->addExtension($data);
        $message = $created
            ? new Message("The extension was added.", Message::COLOR_SUCCESS, 'Success')
            : new Message("The extension could not be added.", Message::COLOR_ERROR, 'Error');
        $this->mainController->index($message);
    }
}