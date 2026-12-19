<?php

namespace helpers;

/**
 * Un message à afficher à l'utilisateur, avec un titre et une couleur.
 */
class Message
{
    public const COLOR_SUCCESS = 'success';
    public const COLOR_ERROR = 'error';
    public const COLOR_INFO = 'info';

    private string $message;
    private string $color;
    private string $title;

    public function __construct(string $message, string $color = self::COLOR_INFO, string $title = 'Message')
    {
        $this->message = $message;
        $this->color = $color;
        $this->title = $title;
    }

    public function getMessage(): string
    {
        return $this->message;
    }

    public function getColor(): string
    {
        return $this->color;
    }

    public function getTitle(): string
    {
        return $this->title;
    }
}