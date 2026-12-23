<?php

namespace App\Filament\Resources\Kinks\Pages;

use App\Filament\Actions\PublishCatalogueAction;
use App\Filament\Resources\Kinks\KinkResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ManageRecords;

class ManageKinks extends ManageRecords
{
    protected static string $resource = KinkResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make(), PublishCatalogueAction::make()];
    }
}
