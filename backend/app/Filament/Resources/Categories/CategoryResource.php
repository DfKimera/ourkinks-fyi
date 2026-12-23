<?php

namespace App\Filament\Resources\Categories;

use App\Filament\Resources\Categories\Pages\ManageCategories;
use App\Filament\Support\CatalogueFields;
use App\Models\Category;
use BackedEnum;
use Filament\Actions\EditAction;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Model;

class CategoryResource extends Resource
{
    protected static ?string $model = Category::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedFolder;

    protected static ?string $recordTitleAttribute = 'label';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            CatalogueFields::slug(),
            CatalogueFields::label(),
            CatalogueFields::description(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('label')->searchable(),
                TextColumn::make('slug')->label('ID')->searchable(),
                TextColumn::make('kinks_count')->label('Kinks')->counts('kinks'),
                CatalogueFields::archivedColumn(),
            ])
            ->defaultSort('position')
            ->reorderable('position')
            ->paginated(false)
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
        return ['index' => ManageCategories::route('/')];
    }
}
