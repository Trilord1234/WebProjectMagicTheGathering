<?php

namespace services;

use exceptions\ExtensionNotFoundException;
use models\Extension;
use models\ExtensionDAO;

/**
 * Transforme les données brutes du DAO en objets Extension.
 */
class ExtensionService
{
    private ExtensionDAO $extensionDAO;

    public function __construct()
    {
        $this->extensionDAO = new ExtensionDAO();
    }

    /**
     * Retourne toutes les extensions sous forme d'objets Extension.
     * @return Extension[]
     */
    public function getAll(): array
    {
        $extensions = [];
        foreach ($this->extensionDAO->getAll() as $row) {
            $extensions[] = $this->createExtension($row);
        }
        return $extensions;
    }

    /**
     * Retourne une extension à partir de son id.
     * @throws ExtensionNotFoundException si l'id n'existe pas
     */
    public function getByID(int $id): Extension
    {
        return $this->createExtension($this->extensionDAO->getByID($id));
    }

    /**
     * Ajoute une extension en base.
     * Retourne true si l'extension a bien été ajoutée.
     */
    public function addExtension(array $data): bool
    {
        $extension = $this->createExtension($data);
        return $this->extensionDAO->createExtension($extension) > 0;
    }

    /**
     * Crée un objet Extension à partir d'une ligne de la base.
     */
    private function createExtension(array $data): Extension
    {
        $extension = new Extension();
        $extension->hydrate($data);
        return $extension;
    }
}