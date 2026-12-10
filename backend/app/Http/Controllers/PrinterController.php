<?php

namespace App\Http\Controllers;

use App\Mail\SendDocumentToPrinter;
use App\Models\Document;
use App\Models\DocumentLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class PrinterController extends Controller
{
    /**
     * Send document to printer email
     *
     * @param Document $document
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function sendDocument(Document $document, Request $request)
    {
        // Check if document belongs to user
        if (!$document->isOwnedBy($request->user())) {
            return response()->json([
                'error' => 'Nieautoryzowany dostęp do dokumentu',
            ], 403);
        }

        // Check if document exists
        if ($document->status === 'deleted') {
            return response()->json([
                'error' => 'Dokument nie istnieje',
            ], 404);
        }

        try {
            // Get printer email from configuration
            $printerEmail = config('app.printer_email');

            if (!$printerEmail) {
                throw new \Exception('Printer email is not configured');
            }

            // Return SMTP errors to the user instead of reporting a queued message as sent.
            Mail::to($printerEmail)->sendNow(new SendDocumentToPrinter($document));

            // Log successful send
            DocumentLog::create([
                'document_id' => $document->id,
                'status' => 'sent',
                'sent_at' => now(),
                'error_message' => null,
            ]);

            // Update document status
            $document->update(['status' => 'completed']);

            return response()->json([
                'message' => 'Dokument został wysłany do drukarki',
                'document' => $document,
            ], 200);
        } catch (\Exception $e) {
            // Log failed send
            DocumentLog::create([
                'document_id' => $document->id,
                'status' => 'failed',
                'sent_at' => null,
                'error_message' => $e->getMessage(),
            ]);

            // Update document status
            $document->update(['status' => 'failed']);

            return response()->json([
                'error' => 'Błąd wysyłania dokumentu: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get document send logs
     *
     * @param Document $document
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getLogs(Document $document, Request $request)
    {
        // Check if document belongs to user
        if (!$document->isOwnedBy($request->user())) {
            return response()->json([
                'error' => 'Nieautoryzowany dostęp do dokumentu',
            ], 403);
        }

        return response()->json([
            'logs' => $document->logs()->orderBy('created_at', 'desc')->get(),
        ], 200);
    }
}
