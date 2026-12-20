<?php

declare(strict_types=1);
namespace tests;

use config\Config;
use config\ConfigMode;
use exceptions\CardNotFoundException;
use models\Card;
use PHPUnit\Framework\TestCase;
use services\CardService;

final class CardTest extends TestCase
{
    private CardService $cardService;

    /**
     * Exécuté avant chaque test : on passe en mode test (base mtg_collection_test).
     */
    protected function setUp(): void
    {
        Config::setMode(ConfigMode::TESTMODE);
        $this->cardService = new CardService();
    }

    /**
     * Exécuté après chaque test : on remet le mode normal.
     */
    protected function tearDown(): void
    {
        Config::setMode(ConfigMode::DEBUGMODE);
    }

    public function testGetAllCards(): void
    {
        $cards = $this->cardService->getAll();

        $this->assertCount(5, $cards);
        $this->assertContainsOnlyInstancesOf(Card::class, $cards);
    }

    public function testGetOneCardByID(): void
    {
        $card = $this->cardService->getByID('01a25580-bd82-7fab-8979-8ce8cf0b2831');

        $this->assertSame('Guy in the Chair', $card->getName());
        $this->assertSame('{2}{G}', $card->getCost());
        $this->assertSame(2, $card->getPower());
        $this->assertSame(3, $card->getToughness());
        $this->assertSame('spm', $card->getExtension()->getCode());
    }

    public function testGetBonusCard(): void
    {
        $card = $this->cardService->getByID('51159ca4-7727-415b-8f09-e8515f832f3e');

        $this->assertSame('Black Lotus', $card->getName());
        $this->assertSame('Bonus', $card->getRarity());
        $this->assertSame('vma', $card->getExtension()->getCode());
    }

    public function testGetNonExistentID(): void
    {
        $this->expectException(CardNotFoundException::class);

        $this->cardService->getByID('id-qui-nexiste-pas');
    }
}