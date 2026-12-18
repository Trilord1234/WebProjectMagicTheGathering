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
     */
    public function getAll(): array
    {
        return $this->execRequest('SELECT * FROM card')->fetchAll();
    }

    /**
     * Retourne les données d'une carte à partir de son id.
     * @throws CardNotFoundException si aucune carte n'a cet id
     */
    public function getByID(string $id): array
    {
        $row = $this->execRequest('SELECT * FROM card WHERE id = ?', [$id])->fetch();
        if ($row === false) {
            throw new CardNotFoundException("Carte introuvable : $id");
        }
        return $row;
    }
}