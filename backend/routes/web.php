<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Dummy route for authentication redirects (required by Laravel auth config)
Route::get('/login', function () {
    return response()->json(['message' => 'Login endpoint not available. Use /api/auth/login']);
})->name('login');
