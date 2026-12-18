<?php

namespace exceptions;

use Exception;

/**
 * Levée quand une carte demandée n'existe pas en base.
 */
class CardNotFoundException extends Exception
{
}