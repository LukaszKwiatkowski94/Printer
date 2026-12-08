<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDocumentRequest;
use App\Models\Document;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class DocumentController extends Controller
{
    /**
     * Get all documents for authenticated user
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function index(Request $request)
    {
        $documents = Document::where('user_id', $request->user()->id)
            ->with('logs')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'documents' => $documents,
        ], 200);
    }

    /**
     * Upload a new document
     *
     * @param StoreDocumentRequest $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(StoreDocumentRequest $request)
    {
        $user = $request->user();
        $file = $request->file('document');

        // Create user documents directory
        $userPath = "documents/user_{$user->id}";
        if (!Storage::exists($userPath)) {
            Storage::makeDirectory($userPath);
        }

        // Store file with original name
        $filename = $file->getClientOriginalName();
        $filePath = $file->storeAs($userPath, $filename);

        // Create document record
        $document = Document::create([
            'user_id' => $user->id,
            'filename' => $filename,
            'file_path' => $filePath,
            'status' => 'uploaded',
        ]);

        return response()->json([
            'message' => 'Dokument został przesłany pomyślnie',
            'document' => $document,
        ], 201);
    }

    /**
     * Get specific document details
     *
     * @param Document $document
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function show(Document $document, Request $request)
    {
        // Check if document belongs to user
        if (!$document->isOwnedBy($request->user())) {
            return response()->json([
                'error' => 'Nieautoryzowany dostęp do dokumentu',
            ], 403);
        }

        return response()->json([
            'document' => $document->load('logs'),
        ], 200);
    }

    /**
     * Delete a document
     *
     * @param Document $document
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy(Document $document, Request $request)
    {
        // Check if document belongs to user
        if (!$document->isOwnedBy($request->user())) {
            return response()->json([
                'error' => 'Nieautoryzowany dostęp do dokumentu',
            ], 403);
        }

        // Delete file from storage
        if (Storage::exists($document->file_path)) {
            Storage::delete($document->file_path);
        }

        // Delete document record
        $document->delete();

        return response()->json([
            'message' => 'Dokument został usunięty',
        ], 200);
    }

    /**
     * Download a document
     *
     * @param Document $document
     * @param Request $request
     * @return \Symfony\Component\HttpFoundation\StreamedResponse
     */
    public function download(Document $document, Request $request)
    {
        // Check if document belongs to user
        if (!$document->isOwnedBy($request->user())) {
            return response()->json([
                'error' => 'Nieautoryzowany dostęp do dokumentu',
            ], 403);
        }

        if (!Storage::exists($document->file_path)) {
            return response()->json([
                'error' => 'Plik nie został znaleziony',
            ], 404);
        }

        return Storage::download($document->file_path, $document->filename);
    }
}
