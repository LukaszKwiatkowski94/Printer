<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserActivationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_inactive_user_without_token(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'New User',
            'email' => 'new@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonPath('pending_activation', true)
            ->assertJsonMissingPath('token');

        $this->assertDatabaseHas('users', [
            'email' => 'new@example.com',
            'is_active' => false,
            'is_admin' => false,
        ]);
    }

    public function test_inactive_user_gets_pending_activation_message(): void
    {
        $user = User::factory()->create([
            'email' => 'pending@example.com',
            'is_active' => false,
            'activated_at' => null,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertForbidden()
            ->assertJsonPath('code', 'account_pending_activation')
            ->assertJsonMissingPath('token');
    }

    public function test_active_user_can_login_and_use_documents(): void
    {
        $user = User::factory()->create(['is_active' => true]);

        $login = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $login->assertOk()->assertJsonStructure(['token', 'user']);

        $this->withToken($login->json('token'))
            ->getJson('/api/user/printer-settings')
            ->assertOk();
    }

    public function test_inactive_user_cannot_use_documents_with_existing_token(): void
    {
        $user = User::factory()->create(['is_active' => true]);
        $token = $user->createToken('test')->plainTextToken;
        $user->update(['is_active' => false]);

        $this->withToken($token)
            ->getJson('/api/user/printer-settings')
            ->assertForbidden()
            ->assertJsonPath('code', 'account_pending_activation');
    }

    public function test_admin_can_activate_user(): void
    {
        $admin = User::factory()->create(['is_active' => true, 'is_admin' => true]);
        $pending = User::factory()->create(['is_active' => false, 'activated_at' => null]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/admin/users/{$pending->id}/activation", [
                'is_active' => true,
            ])
            ->assertOk()
            ->assertJsonPath('user.is_active', true);

        $this->assertDatabaseHas('users', [
            'id' => $pending->id,
            'is_active' => true,
        ]);
    }

    public function test_regular_user_cannot_use_admin_endpoint(): void
    {
        $user = User::factory()->create(['is_active' => true, 'is_admin' => false]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/admin/users')
            ->assertForbidden()
            ->assertJsonPath('code', 'admin_required');
    }
}
