<?php

namespace App\Filament\Support;

use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Tables\Columns\IconColumn;
use Illuminate\Database\Eloquent\Model;

/**
 * The fields, columns and actions that categories and kinks share.
 */
class CatalogueFields
{
    public static function slug(): TextInput
    {
        return TextInput::make('slug')
            ->label('ID')
            ->helperText('You cannot change the ID after you save it.')
            ->required()
            ->maxLength(255)
            ->regex('/^[a-z0-9]+(-[a-z0-9]+)*\z/')
            ->unique(ignoreRecord: true)
            ->disabledOn('edit')
            ->dehydrated(fn (string $operation): bool => $operation === 'create');
    }

    public static function label(): TextInput
    {
        return TextInput::make('label')->required()->maxLength(255);
    }

    public static function description(): Textarea
    {
        return Textarea::make('description')->rows(3);
    }

    public static function archivedColumn(): IconColumn
    {
        return IconColumn::make('archived_at')
            ->label('Archived')
            ->boolean()
            ->state(fn (Model $record): bool => $record->isArchived());
    }

    public static function archiveAction(): Action
    {
        return Action::make('archive')
            ->requiresConfirmation()
            ->color('warning')
            ->visible(fn (Model $record): bool => ! $record->isArchived())
            ->action(fn (Model $record) => $record->archive());
    }

    public static function restoreAction(): Action
    {
        return Action::make('restore')
            ->visible(fn (Model $record): bool => $record->isArchived())
            ->action(fn (Model $record) => $record->restore());
    }
}
