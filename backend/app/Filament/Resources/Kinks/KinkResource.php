<?php

namespace App\Filament\Resources\Kinks;

use App\Filament\Resources\Kinks\Pages\ManageKinks;
use App\Filament\Support\CatalogueFields;
use App\Models\Kink;
use BackedEnum;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Filters\TernaryFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Model;

class KinkResource extends Resource
{
    protected static ?string $model = Kink::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedListBullet;

    protected static ?string $recordTitleAttribute = 'label';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            CatalogueFields::slug(),
            Select::make('category_id')
                ->label('Category')
                ->relationship('category', 'label', fn ($query) => $query->ordered())
                ->required(),
            CatalogueFields::label(),
            CatalogueFields::description(),
            TagsInput::make('aliases'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('label')->searchable(),
                TextColumn::make('slug')->label('ID')->searchable(),
                TextColumn::make('category.label'),
                CatalogueFields::archivedColumn(),
            ])
            ->filters([
                SelectFilter::make('category')->relationship('category', 'label'),
                TernaryFilter::make('archived_at')->label('Archived')->nullable(),
            ])
            ->defaultGroup('category.label')
            ->defaultSort('position')
            ->reorderable('position')
            ->recordActions([
                EditAction::make(),
                CatalogueFields::archiveAction(),
                CatalogueFields::restoreAction(),
            ]);
    }

    public static function canDelete(Model $record): bool
    {
        return false;
    }

    public static function canDeleteAny(): bool
    {
        return false;
    }

    public static function getPages(): array
    {
        return ['index' => ManageKinks::route('/')];
    }
}
