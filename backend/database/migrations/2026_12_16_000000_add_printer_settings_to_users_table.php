<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'printer_emails')) {
                $table->json('printer_emails')->nullable()->after('email');
            }

            if (! Schema::hasColumn('users', 'include_email_body')) {
                $table->boolean('include_email_body')->default(true)->after('printer_emails');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'printer_emails')) {
                $table->dropColumn('printer_emails');
            }

            if (Schema::hasColumn('users', 'include_email_body')) {
                $table->dropColumn('include_email_body');
            }
        });
    }
};
