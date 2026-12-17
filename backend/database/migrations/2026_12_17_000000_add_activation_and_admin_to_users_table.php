<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_active')->default(false);
            $table->boolean('is_admin')->default(false);
            $table->timestamp('activated_at')->nullable();
        });

        DB::table('users')->update([
            'is_active' => true,
            'activated_at' => now(),
        ]);

        DB::table('users')
            ->where('email', 'admin@example.com')
            ->update(['is_admin' => true]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_active', 'is_admin', 'activated_at']);
        });
    }
};
