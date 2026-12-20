<?php

namespace exceptions;

use Exception;

/**
 * Thrown when a requested card does not exist in the database.
 */
class CardNotFoundException extends Exception
{
}