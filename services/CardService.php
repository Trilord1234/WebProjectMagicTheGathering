<?php

namespace services;

use PDOException;
use helpers\UUID;
use exceptions\CardNotFoundException;
use exceptions\ExtensionNotFoundException;
use models\Card;
use models\CardDAO;

/**
 * Coordinates the DAOs to create complete Card objects (with their extension).
 * Also writes a log for each creation, modification and deletion.
 */
class CardService
{
    private CardDAO $cardDAO;
    private ExtensionService $extensionService;
    private LogService $logService;

    public function __construct()
    {
        $this->cardDAO = new CardDAO();
        $this->extensionService = new ExtensionService();
        $this->logService = new LogService();
    }

    /**
     * Returns all the cards as Card objects.
     * @return Card[]
     */
    public function getAll(): array
    {
        $cards = [];
        foreach ($this->cardDAO->getAll() as $row) {
            $cards[] = $this->createCard($row);
        }
        return $cards;
    }

    /**
     * Returns a card from its id.
     * @throws CardNotFoundException if the id does not exist
     */
    public function getByID(string $id): Card
    {
        return $this->createCard($this->cardDAO->getByID($id));
    }

    /**
     * Adds a card to the database with a new id.
     * Returns true if the card was added (false if the extension does not exist or if the database refuses).
     * @param array<string, mixed> $data
     */
    public function addCard(array $data): bool
    {
        $name = $data['name'] ?? '?';
        try {
            $card = $this->createCard($data);
            $card->setId(UUID::uuid7());
            $created = $this->cardDAO->createCard($card) > 0;
        } catch (ExtensionNotFoundException | PDOException $e) {
            $this->logService->log(LogService::CREATE, LogService::FAILURE, "card \"$name\" : " . $e->getMessage());
            return false;
        }

        $status = $created ? LogService::SUCCESS : LogService::FAILURE;
        $this->logService->log(LogService::CREATE, $status, "card \"$name\" (id " . $card->getId() . ')');
        return $created;
    }

    /**
     * Deletes a card.
     * Returns true if a card was deleted.
     */
    public function deleteCard(string $id): bool
    {
        try {
            $deleted = $this->cardDAO->deleteCard($id) > 0;
        } catch (PDOException $e) {
            $this->logService->log(LogService::DELETE, LogService::FAILURE, "card $id : " . $e->getMessage());
            return false;
        }

        $status = $deleted ? LogService::SUCCESS : LogService::FAILURE;
        $this->logService->log(LogService::DELETE, $status, "card $id");
        return $deleted;
    }

    /**
     * Edits an existing card with the new data.
     * @throws CardNotFoundException if the id does not exist
     * @throws ExtensionNotFoundException if the extension does not exist
     * @param array<string, mixed> $data
     */
    public function editCard(array $data): void
    {
        $id = $data['id'] ?? '?';
        try {
            $card = $this->createCard($data);
            // Throws CardNotFoundException if the card does not exist
            $this->cardDAO->getByID($card->getId());
            $this->cardDAO->editCard($card);
        } catch (CardNotFoundException | ExtensionNotFoundException | PDOException $e) {
            $this->logService->log(LogService::UPDATE, LogService::FAILURE, "card $id : " . $e->getMessage());
            throw $e;
        }

        $this->logService->log(LogService::UPDATE, LogService::SUCCESS, "card $id");
    }

    /**
     * Creates a Card object from a row of the database or from a form.
     * The database and the forms give the id of the extension: it is replaced by the Extension object.
     * @throws ExtensionNotFoundException if the extension does not exist
     * @param array<string, mixed> $data
     */
    private function createCard(array $data): Card
    {
        $data['extension'] = $this->extensionService->getByID((int) $data['extension']);
        $card = new Card();
        $card->hydrate($data);
        return $card;
    }
}