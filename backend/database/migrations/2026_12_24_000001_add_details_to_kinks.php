<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kinks', function (Blueprint $table): void {
            $table->string('group')->nullable();
            $table->text('explanation')->nullable();
            $table->boolean('has_position')->default(true);
            // The JSON type of MySQL changes the order of the keys. A text column has no default there.
            $table->text('variants')->nullable();
            $table->text('image')->nullable();
        });

        DB::table('kinks')->update(['variants' => '[]']);
    }

    public function down(): void
    {
        Schema::table('kinks', function (Blueprint $table): void {
            $table->dropColumn(['group', 'explanation', 'has_position', 'variants', 'image']);
        });
    }
};
