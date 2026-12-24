<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('label');
            $table->text('description')->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
        });

        Schema::create('kinks', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->foreignId('category_id')->constrained()->restrictOnDelete();
            $table->string('label');
            $table->text('description')->nullable();
            $table->json('aliases');
            $table->unsignedInteger('position')->default(0);
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
        });

        Schema::create('parameters', function (Blueprint $table): void {
            $table->id();
            $table->string('key')->unique();
            // The JSON type of MySQL changes the order of the keys.
            $table->longText('value');
            $table->timestamps();
        });

        Schema::create('catalogue_versions', function (Blueprint $table): void {
            $table->id();
            $table->unsignedInteger('version')->unique();
            $table->longText('payload');
            $table->timestamp('published_at');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('catalogue_versions');
        Schema::dropIfExists('parameters');
        Schema::dropIfExists('kinks');
        Schema::dropIfExists('categories');
    }
};
