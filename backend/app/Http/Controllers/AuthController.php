<?php

namespace App\Http\Controllers;

use App\Models\PrinterSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Register a new user
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'is_active' => false,
            'is_admin' => false,
            'activated_at' => null,
        ]);

        return response()->json([
            'message' => 'Konto zostało utworzone i oczekuje na aktywację przez administratora.',
            'pending_activation' => true,
            'user' => $user,
        ], 201);
    }

    /**
     * Login user
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are invalid.'],
            ]);
        }

        if (!$user->is_active) {
            return response()->json([
                'message' => 'Twoje konto oczekuje na aktywację przez administratora. Nie możesz jeszcze korzystać z aplikacji.',
                'code' => 'account_pending_activation',
            ], 403);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'User logged in successfully',
            'user' => $user,
            'token' => $token,
        ], 200);
    }

    /**
     * Get authenticated user
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user(),
        ], 200);
    }

    /**
     * Logout user
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'User logged out successfully',
        ], 200);
    }

    public function printerSettings(Request $request)
    {
        return response()->json([
            'printer_settings' => $request->user()->printerSettings()->orderBy('id')->get(),
        ]);
    }

    public function storePrinterSetting(Request $request)
    {
        $validated = $this->validatePrinterSetting($request);

        $printerSetting = $request->user()->printerSettings()->create($validated);

        return response()->json([
            'message' => 'Drukarka została dodana',
            'printer_setting' => $printerSetting,
        ], 201);
    }

    public function updatePrinterSetting(Request $request, PrinterSetting $printerSetting)
    {
        if ($printerSetting->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Nieautoryzowany dostęp do drukarki'], 403);
        }

        $validated = $this->validatePrinterSetting($request, $printerSetting->id);
        $printerSetting->update($validated);

        return response()->json([
            'message' => 'Drukarka została zaktualizowana',
            'printer_setting' => $printerSetting,
        ]);
    }

    public function destroyPrinterSetting(Request $request, PrinterSetting $printerSetting)
    {
        if ($printerSetting->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Nieautoryzowany dostęp do drukarki'], 403);
        }

        $printerSetting->delete();

        return response()->json(['message' => 'Drukarka została usunięta']);
    }

    private function validatePrinterSetting(Request $request, ?int $printerSettingId = null): array
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => [
                'required',
                'email:rfc',
                'max:255',
                Rule::unique('printer_settings', 'email')
                    ->where(fn($query) => $query->where('user_id', $request->user()->id))
                    ->ignore($printerSettingId),
            ],
            'include_email_body' => 'required|boolean',
        ]);

        $validated['email'] = mb_strtolower(trim($validated['email']));
        $domain = substr(strrchr($validated['email'], '@'), 1);

        if (in_array($domain, ['example.com', 'example.net', 'example.org', 'invalid'], true)) {
            throw ValidationException::withMessages([
                'email' => ['Adres musi prowadzić do istniejącej skrzynki pocztowej, a nie domeny testowej.'],
            ]);
        }

        return $validated;
    }
}
