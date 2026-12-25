<?php

namespace App\Filament\Resources\Kinks;

use App\Filament\Resources\Kinks\Pages\ManageKinks;
use App\Filament\Support\CatalogueFields;
use App\Models\Kink;
use BackedEnum;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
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
            TextInput::make('group')
                ->maxLength(255)
                ->helperText('Kinks with the same group are together in the full list.'),
            CatalogueFields::description()
                ->helperText('A short text below the name.'),
            Textarea::make('explanation')
                ->rows(4)
                ->helperText('The text that the information button shows.'),
            TagsInput::make('aliases'),
            Toggle::make('has_position')
                ->label('Ask for a position')
                ->default(true),
            Toggle::make('common')
                ->label('Show in the short list'),
            Select::make('sides')
                ->label('Interest')
                ->options([
                    'both' => 'Two numbers: giving and receiving',
                    'worn' => 'Two numbers: on me and on a partner',
                    'one' => 'One number',
                ])
                ->default('both')
                ->selectablePlaceholder(false)
                ->required(),
            Repeater::make('variants')
                ->label('Types')
                ->helperText('The user can select one or more. Do not change or remove an ID after you publish it.')
                ->schema([
                    TextInput::make('id')->label('ID')->required()->distinct()->regex('/^[a-z0-9]+(-[a-z0-9]+)*\z/'),
                    TextInput::make('label')->required()->maxLength(255),
                ])
                ->columns(2)
                ->defaultItems(0),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('label')->searchable(),
                TextColumn::make('slug')->label('ID')->searchable(),
                TextColumn::make('category.label'),
                TextColumn::make('group'),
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
