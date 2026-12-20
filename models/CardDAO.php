<?php

namespace models;

use exceptions\CardNotFoundException;

/**
 * Accès aux cartes dans la base de données.
 */
class CardDAO extends BasePDODAO
{
    /**
     * Retourne toutes les cartes sous forme de tableaux bruts.
     * @return array<int, array<string, mixed>>
     */
    public function getAll(): array
    {
        return $this->execRequest('SELECT * FROM card')->fetchAll();
    }

    /**
     * Retourne les données d'une carte à partir de son id.
     * @throws CardNotFoundException si aucune carte n'a cet id
     * @return array<string, mixed>
     */
    public function getByID(string $id): array
    {
        $row = $this->execRequest('SELECT * FROM card WHERE id = ?', [$id])->fetch();
        if ($row === false) {
            throw new CardNotFoundException("Carte introuvable : $id");
        }
        return $row;
    }

    /**
     * Insère une carte dans la base.
     * Retourne le nombre de lignes ajoutées (1 si tout s'est bien passé).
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
     * Supprime une carte à partir de son id.
     * Retourne le nombre de lignes supprimées (0 si l'id n'existe pas).
     */
    public function deleteCard(string $id): int
    {
        return $this->execRequest('DELETE FROM card WHERE id = ?', [$id])->rowCount();
    }

    /**
     * Met à jour tous les champs d'une carte (sauf son id).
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