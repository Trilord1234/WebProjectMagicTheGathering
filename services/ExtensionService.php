<?php

namespace services;

use PDOException;
use exceptions\ExtensionNotFoundException;
use models\Extension;
use models\ExtensionDAO;

/**
 * Transforme les données brutes du DAO en objets Extension.
 */
class ExtensionService
{
    private ExtensionDAO $extensionDAO;
    private LogService $logService;

    public function __construct()
    {
        $this->extensionDAO = new ExtensionDAO();
        $this->logService = new LogService();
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
     * @param array<string, mixed> $data
     */
    public function addExtension(array $data): bool
    {
        $name = $data['name'] ?? '?';
        try {
            $created = $this->extensionDAO->createExtension($this->createExtension($data)) > 0;
        } catch (PDOException $e) {
            $this->logService->log(LogService::CREATE, LogService::FAILURE, "extension \"$name\" : " . $e->getMessage());
            return false;
        }

        $status = $created ? LogService::SUCCESS : LogService::FAILURE;
        $this->logService->log(LogService::CREATE, $status, "extension \"$name\"");
        return $created;
    }

    /**
     * Crée un objet Extension à partir d'une ligne de la base ou d'un formulaire.
     * @param array<string, mixed> $data
     */
    private function createExtension(array $data): Extension
    {
        $extension = new Extension();
        $extension->hydrate($data);
        return $extension;
    }
}