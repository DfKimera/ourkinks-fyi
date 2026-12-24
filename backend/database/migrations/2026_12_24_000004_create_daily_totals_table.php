<?php

use App\Actions\Statistics\RecordDailyTotals;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_totals', function (Blueprint $table): void {
            $table->date('date')->primary();
            $table->unsignedInteger('profiles');
            $table->unsignedInteger('shares');
        });

        // The graph starts with the totals at the time of the deployment.
        app(RecordDailyTotals::class)->handle();
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_totals');
    }
};
