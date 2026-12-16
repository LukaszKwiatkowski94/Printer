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
            $user = $request->user();
            $printerSettings = $user->printerSettings()->orderBy('id')->get();

            if ($printerSettings->isEmpty()) {
                return response()->json([
                    'error' => 'Nie skonfigurowano drukarki w ustawieniach konta',
                ], 422);
            }

            $printerSettingId = $request->integer('printer_setting_id');

            if ($printerSettings->count() === 1) {
                $printerSetting = $printerSettings->first();
            } elseif (!$printerSettingId) {
                return response()->json([
                    'error' => 'Wybierz jedną drukarkę',
                ], 422);
            } else {
                $printerSetting = $printerSettings->firstWhere('id', $printerSettingId);
            }

            if (!$printerSetting) {
                return response()->json([
                    'error' => 'Wybrana drukarka nie należy do tego konta',
                ], 422);
            }

            $sentAt = now()->toImmutable();
            $printLog = DocumentLog::create([
                'document_id' => $document->id,
                'status' => 'pending',
                'sent_at' => null,
                'error_message' => null,
            ]);

            // Return SMTP errors to the user instead of reporting a queued message as sent.
            Mail::to($printerSetting->email)->sendNow(new SendDocumentToPrinter(
                $document,
                (bool) $printerSetting->include_email_body,
                $printLog->id,
                $sentAt
            ));

            $printLog->update([
                'status' => 'sent',
                'sent_at' => $sentAt,
                'error_message' => null,
            ]);

            // Update document status
            $document->update(['status' => 'completed']);

            return response()->json([
                'message' => 'Dokument został przekazany serwerowi pocztowemu',
                'document' => $document,
            ], 200);
        } catch (\Exception $e) {
            if (isset($printLog)) {
                $printLog->update([
                    'status' => 'failed',
                    'sent_at' => null,
                    'error_message' => $e->getMessage(),
                ]);
            } else {
                DocumentLog::create([
                    'document_id' => $document->id,
                    'status' => 'failed',
                    'sent_at' => null,
                    'error_message' => $e->getMessage(),
                ]);
            }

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
