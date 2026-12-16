<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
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
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'User registered successfully',
            'user' => $user,
            'token' => $token,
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
        $user = $request->user();

        return response()->json([
            'printer_emails' => $user->printer_emails ?? [],
            'include_email_body' => $user->include_email_body,
        ]);
    }

    public function updatePrinterSettings(Request $request)
    {
        $validated = $request->validate([
            'printer_emails' => 'present|array|max:20',
            'printer_emails.*' => 'required|email:rfc|max:255',
            'include_email_body' => 'required|boolean',
        ]);

        $printerEmails = array_values(array_unique(array_map(
            fn(string $email) => mb_strtolower(trim($email)),
            $validated['printer_emails']
        )));

        $reservedDomains = ['example.com', 'example.net', 'example.org', 'invalid'];
        foreach ($printerEmails as $printerEmail) {
            $domain = substr(strrchr($printerEmail, '@'), 1);
            if (in_array($domain, $reservedDomains, true)) {
                throw ValidationException::withMessages([
                    'printer_emails' => ['Adres musi prowadzić do istniejącej skrzynki pocztowej, a nie domeny testowej.'],
                ]);
            }
        }

        $request->user()->update([
            'printer_emails' => $printerEmails,
            'include_email_body' => $validated['include_email_body'],
        ]);

        return response()->json([
            'message' => 'Ustawienia drukarki zostały zapisane',
            'printer_emails' => $printerEmails,
            'include_email_body' => $validated['include_email_body'],
        ]);
    }
}
