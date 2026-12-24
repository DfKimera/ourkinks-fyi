<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('profiles', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->char('write_token_hash', 64);
            $table->string('password_hash')->nullable();
            $table->unsignedSmallInteger('crypto_version');
            $table->unsignedInteger('revision');
            $table->longText('owner_envelope');
            $table->timestamps();
        });

        Schema::create('profile_sections', function (Blueprint $table): void {
            $table->id();
            $table->foreignUuid('profile_id')->constrained()->cascadeOnDelete();
            // MySQL ignores the letter case of text, but not of binary columns.
            $table->string('name', 32)->charset('binary');
            $table->longText('ciphertext');
            $table->unique(['profile_id', 'name']);
        });

        Schema::create('shares', function (Blueprint $table): void {
            $table->id();
            $table->foreignUuid('profile_id')->constrained()->cascadeOnDelete();
            $table->char('salt', 22)->charset('binary');
            $table->char('read_token_hash', 64);
            $table->string('password_hash')->nullable();
            $table->longText('envelope');
            $table->unique(['profile_id', 'salt']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shares');
        Schema::dropIfExists('profile_sections');
        Schema::dropIfExists('profiles');
    }
};
