<?php

namespace App\Console\Commands;

use App\Models\CatalogueVersion;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

#[Signature('catalogue:export {path : The file to write}')]
#[Description('Write the published catalogue to a JSON file')]
class ExportCatalogue extends Command
{
    public function handle(): int
    {
        $catalogue = CatalogueVersion::latestPublished();

        if ($catalogue === null) {
            $this->error('There is no published catalogue.');

            return self::FAILURE;
        }

        $json = json_encode($catalogue->payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);

        // PHP indents with 4 spaces. The snapshot uses 2.
        $json = preg_replace_callback('/^ +/m', fn (array $match): string => str_repeat(' ', intdiv(strlen($match[0]), 2)), $json);

        File::put($this->argument('path'), $json."\n");
        $this->info("Version {$catalogue->version} is in {$this->argument('path')}.");

        return self::SUCCESS;
    }
}
