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
            if (! Schema::hasColumn('users', 'is_active')) {
                $table->boolean('is_active')->default(false);
            }

            if (! Schema::hasColumn('users', 'is_admin')) {
                $table->boolean('is_admin')->default(false);
            }

            if (! Schema::hasColumn('users', 'activated_at')) {
                $table->timestamp('activated_at')->nullable();
            }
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
            $columns = array_filter([
                'is_active' => Schema::hasColumn('users', 'is_active'),
                'is_admin' => Schema::hasColumn('users', 'is_admin'),
                'activated_at' => Schema::hasColumn('users', 'activated_at'),
            ]);

            $table->dropColumn(array_keys($columns));
        });
    }
};
