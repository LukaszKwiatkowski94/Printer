<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('printer_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('email');
            $table->boolean('include_email_body')->default(true);
            $table->timestamps();

            $table->unique(['user_id', 'email']);
        });

        $users = DB::table('users')->get(['id', 'printer_emails', 'include_email_body']);

        foreach ($users as $user) {
            $emails = json_decode((string) $user->printer_emails, true);
            if (!is_array($emails)) {
                continue;
            }

            $rows = [];
            foreach (array_values(array_unique($emails)) as $index => $email) {
                $email = mb_strtolower(trim((string) $email));
                if ($email === '') {
                    continue;
                }

                $rows[] = [
                    'user_id' => $user->id,
                    'name' => 'Drukarka ' . ($index + 1),
                    'email' => $email,
                    'include_email_body' => (bool) $user->include_email_body,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }

            if ($rows !== []) {
                DB::table('printer_settings')->insert($rows);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('printer_settings');
    }
};
