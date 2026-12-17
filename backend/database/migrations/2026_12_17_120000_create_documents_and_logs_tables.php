<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('documents')) {
            Schema::create('documents', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('filename');
                $table->string('file_path', 500);
                $table->string('status', 50)->default('uploaded');
                $table->timestamps();

                $table->index(['user_id', 'created_at']);
                $table->index('status');
            });
        }

        if (! Schema::hasTable('document_logs')) {
            Schema::create('document_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('document_id')->constrained()->cascadeOnDelete();
                $table->string('status', 50);
                $table->timestamp('sent_at')->nullable();
                $table->text('error_message')->nullable();
                $table->timestamp('created_at')->nullable();

                $table->index(['document_id', 'created_at']);
                $table->index('status');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('document_logs');
        Schema::dropIfExists('documents');
    }
};
