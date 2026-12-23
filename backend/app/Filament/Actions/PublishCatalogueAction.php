<?php

namespace App\Filament\Actions;

use App\Actions\Catalogue\PublishCatalogue;
use App\Models\CatalogueVersion;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Support\Icons\Heroicon;

class PublishCatalogueAction
{
    public static function make(): Action
    {
        return Action::make('publish')
            ->label('Publish')
            ->icon(Heroicon::OutlinedCloudArrowUp)
            ->requiresConfirmation()
            ->modalHeading('Publish the catalogue')
            ->modalDescription(function (): string {
                $current = CatalogueVersion::latestPublished()?->version;

                return ($current === null ? 'There is no published version. ' : "The current version is {$current}. ")
                    .'Publish the saved changes as a new version?';
            })
            ->action(function (PublishCatalogue $publish): void {
                $version = $publish->handle(auth()->user());

                Notification::make()->success()->title("Version {$version->version} is published.")->send();
            });
    }
}
