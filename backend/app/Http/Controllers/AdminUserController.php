<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    public function index()
    {
        return response()->json([
            'users' => User::query()
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'is_active', 'is_admin', 'activated_at', 'created_at', 'updated_at']),
        ]);
    }

    public function updateActivation(Request $request, User $user)
    {
        $validated = $request->validate([
            'is_active' => 'required|boolean',
        ]);

        $isActive = (bool) $validated['is_active'];

        if (!$isActive && $request->user()->id === $user->id) {
            return response()->json([
                'message' => 'Nie możesz dezaktywować własnego konta.',
                'code' => 'cannot_deactivate_self',
            ], 422);
        }

        $user->update([
            'is_active' => $isActive,
            'activated_at' => $isActive ? now() : null,
        ]);

        if (!$isActive) {
            $user->tokens()->delete();
        }

        return response()->json([
            'message' => $isActive
                ? 'Konto zostało aktywowane.'
                : 'Konto zostało dezaktywowane.',
            'user' => $user,
        ]);
    }
}
