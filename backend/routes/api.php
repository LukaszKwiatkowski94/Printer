<?php

use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\PrinterController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    // Public routes
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    // Protected routes
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
    });
});

// Protected API routes - Documents
Route::middleware(['auth:sanctum', 'active'])->group(function () {
    // User profile
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::get('/user/printer-settings', [AuthController::class, 'printerSettings']);
    Route::post('/user/printer-settings', [AuthController::class, 'storePrinterSetting']);
    Route::put('/user/printer-settings/{printerSetting}', [AuthController::class, 'updatePrinterSetting']);
    Route::delete('/user/printer-settings/{printerSetting}', [AuthController::class, 'destroyPrinterSetting']);

    // Documents CRUD
    Route::get('/documents', [DocumentController::class, 'index']);
    Route::post('/documents', [DocumentController::class, 'store']);
    Route::get('/documents/{document}', [DocumentController::class, 'show']);
    Route::delete('/documents/{document}', [DocumentController::class, 'destroy']);
    Route::get('/documents/{document}/download', [DocumentController::class, 'download']);

    // Printer routes
    Route::post('/documents/{document}/print', [PrinterController::class, 'sendDocument']);
    Route::get('/documents/{document}/logs', [PrinterController::class, 'getLogs']);
});

Route::middleware(['auth:sanctum', 'active', 'admin'])->prefix('admin')->group(function () {
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::patch('/users/{user}/activation', [AdminUserController::class, 'updateActivation']);
});
