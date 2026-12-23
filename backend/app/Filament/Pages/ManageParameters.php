<?php

namespace App\Filament\Pages;

use App\Actions\Catalogue\UpdateParameters;
use App\Filament\Actions\PublishCatalogueAction;
use App\Models\Parameter;
use App\Support\ParameterSchema;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\ColorPicker;
use Filament\Forms\Components\Field;
use Filament\Forms\Components\Hidden;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Str;

/**
 * @property-read Schema $form
 */
class ManageParameters extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedAdjustmentsHorizontal;

    protected static ?string $title = 'Parameters';

    /** @var array<string, mixed> */
    public ?array $data = [];

    public function mount(): void
    {
        $this->fillForm();
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            ...array_map(
                fn (string $key): Section => $this->section($key, $this->optionList($key)),
                ParameterSchema::OPTION_LISTS,
            ),
            ...array_map(
                fn (string $key): Section => $this->section($key, $this->optionList($key, [
                    TextInput::make('value')->integer()->required(),
                ])),
                ParameterSchema::ROLE_LISTS,
            ),
            $this->section('bodyLevels', $this->optionList('bodyLevels', [
                TextInput::make('painLabel')->required(),
                $this->color(),
            ])),
            ...array_map(
                fn (string $name): Section => $this->section("{$name} scale", $this->scale($name)),
                ParameterSchema::SCALES,
            ),
            Section::make('Comparison thresholds')->collapsible()->columns(3)->schema(array_map(
                fn (string $name): TextInput => TextInput::make("comparison.{$name}")
                    ->label(Str::headline($name))
                    ->integer()
                    ->minValue(0)
                    ->maxValue(ParameterSchema::SCALE_MAX)
                    ->required(),
                ParameterSchema::COMPARISON,
            )),
        ]);
    }

    public function content(Schema $schema): Schema
    {
        return $schema->components([
            Form::make([EmbeddedSchema::make('form')])
                ->id('form')
                ->livewireSubmitHandler('save')
                ->footer([
                    Actions::make([Action::make('save')->label('Save')->submit('save')]),
                ]),
        ]);
    }

    public function save(UpdateParameters $update): void
    {
        $update->handle($this->form->getState());
        $this->fillForm();

        Notification::make()->success()->title('Saved. Publish to make the changes public.')->send();
    }

    protected function getHeaderActions(): array
    {
        return [PublishCatalogueAction::make()];
    }

    private function fillForm(): void
    {
        $data = Parameter::query()->get()
            ->mapWithKeys(fn (Parameter $parameter): array => [$parameter->key => $parameter->value])
            ->all();

        // The form locks the ID of an option that exists.
        foreach ([...ParameterSchema::OPTION_LISTS, ...ParameterSchema::ROLE_LISTS, 'bodyLevels'] as $key) {
            $data[$key] = array_map(fn (array $item): array => [...$item, 'existing' => true], $data[$key] ?? []);
        }

        $this->form->fill($data);
    }

    private function section(string $name, Repeater $repeater): Section
    {
        return Section::make(Str::ucfirst(Str::lower(Str::headline($name))))
            ->collapsible()
            ->collapsed()
            ->schema([$repeater->hiddenLabel()]);
    }

    /**
     * @param  list<Field>  $extra
     */
    private function optionList(string $key, array $extra = []): Repeater
    {
        return Repeater::make($key)
            ->schema([
                Hidden::make('existing')->default(false),
                TextInput::make('id')
                    ->label('ID')
                    ->required()
                    ->regex('/^[a-z0-9]+(-[a-z0-9]+)*\z/')
                    ->distinct()
                    ->disabled(fn (Get $get): bool => (bool) $get('existing'))
                    ->dehydrated(),
                TextInput::make('label')->required(),
                ...$extra,
            ])
            ->columns(2 + count($extra))
            ->deleteAction(fn (Action $action): Action => $action->visible(
                fn (array $arguments, Repeater $component): bool => ! ($component->getRawState()[$arguments['item']]['existing'] ?? false),
            ));
    }

    private function scale(string $name): Repeater
    {
        return Repeater::make("scales.{$name}")
            ->schema([
                TextInput::make('value')->disabled()->dehydrated(),
                TextInput::make('label')->required(),
                $this->color(),
            ])
            ->columns(3)
            ->addable(false)
            ->deletable(false)
            ->reorderable(false);
    }

    private function color(): ColorPicker
    {
        return ColorPicker::make('color')->required()->regex('/^#[0-9a-fA-F]{6}\z/');
    }
}
