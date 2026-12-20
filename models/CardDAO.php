<?php

namespace models;

use exceptions\CardNotFoundException;

/**
 * Access to the cards in the database.
 */
class CardDAO extends BasePDODAO
{
    /**
     * Returns all the cards as raw arrays.
     * @return array<int, array<string, mixed>>
     */
    public function getAll(): array
    {
        return $this->execRequest('SELECT * FROM card')->fetchAll();
    }

    /**
     * Returns the data of a card from its id.
     * @throws CardNotFoundException if no card has this id
     * @return array<string, mixed>
     */
    public function getByID(string $id): array
    {
        $row = $this->execRequest('SELECT * FROM card WHERE id = ?', [$id])->fetch();
        if ($row === false) {
            throw new CardNotFoundException("Card not found: $id");
        }
        return $row;
    }

    /**
     * Inserts a card in the database.
     * Returns the number of rows added (1 if everything went well).
     */
    public function createCard(Card $card): int
    {
        $stmt = $this->execRequest(
            'INSERT INTO card (id, name, cost, types, flavortext, textbox, rarity, power, toughness, extension, illustrator, url_img)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $card->getId(),
                $card->getName(),
                $card->getCost(),
                $card->getTypes(),
                $card->getFlavortext(),
                $card->getTextbox(),
                $card->getRarity(),
                $card->getPower(),
                $card->getToughness(),
                $card->getExtension()->getId(),
                $card->getIllustrator(),
                $card->getUrlImg(),
            ]
        );
        return $stmt->rowCount();
    }
    
    /**
     * Deletes a card from its id.
     * Returns the number of rows deleted (0 if the id does not exist).
     */
    public function deleteCard(string $id): int
    {
        return $this->execRequest('DELETE FROM card WHERE id = ?', [$id])->rowCount();
    }

    /**
     * Updates all the fields of a card (except its id).
     */
    public function editCard(Card $card): void
    {
        $this->execRequest(
            'UPDATE card
             SET name = ?, cost = ?, types = ?, flavortext = ?, textbox = ?, rarity = ?,
                 power = ?, toughness = ?, extension = ?, illustrator = ?, url_img = ?
             WHERE id = ?',
            [
                $card->getName(),
                $card->getCost(),
                $card->getTypes(),
                $card->getFlavortext(),
                $card->getTextbox(),
                $card->getRarity(),
                $card->getPower(),
                $card->getToughness(),
                $card->getExtension()->getId(),
                $card->getIllustrator(),
                $card->getUrlImg(),
                $card->getId(),
            ]
        );
    }
}