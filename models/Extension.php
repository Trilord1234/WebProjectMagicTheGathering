<?php

namespace models;

/**
 * Représente l'extension (le set) à laquelle appartient une carte.
 */
class Extension
{
    private ?int $id = null;
    private string $name;
    private string $code;

    /**
     * Remplit l'extension à partir d'un tableau (une ligne de la base par exemple).
     */
    public function hydrate(array $data): void
    {
        foreach ($data as $key => $value) {
            $method = 'set' . ucfirst($key);
            if (method_exists($this, $method)) {
                $this->$method($value);
            }
        }
    }

    public function getId(): ?int { return $this->id; }
    public function setId(?int $id): void { $this->id = $id; }

    public function getName(): string { return $this->name; }
    public function setName(string $name): void { $this->name = $name; }

    public function getCode(): string { return $this->code; }
    public function setCode(string $code): void { $this->code = $code; }
}