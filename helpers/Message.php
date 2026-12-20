<?php

namespace helpers;

/**
 * A message to show to the user, with a title and a color.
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