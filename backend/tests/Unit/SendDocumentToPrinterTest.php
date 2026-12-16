<?php

namespace Tests\Unit;

use App\Mail\SendDocumentToPrinter;
use App\Models\Document;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SendDocumentToPrinterTest extends TestCase
{
    public function test_it_attaches_the_document_from_the_local_storage_disk(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('documents/user_1/report.pdf', '%PDF-1.4 test');

        $document = new Document();
        $document->forceFill([
            'filename' => 'report.pdf',
            'file_path' => 'documents/user_1/report.pdf',
        ]);

        $attachments = (new SendDocumentToPrinter($document))->attachments();

        $this->assertCount(1, $attachments);
        $this->assertSame('report.pdf', $attachments[0]->as);
    }

    public function test_subject_contains_print_document_and_date_ids(): void
    {
        $document = new Document();
        $document->forceFill(['id' => 42, 'filename' => 'report.pdf']);

        $mail = new SendDocumentToPrinter(
            $document,
            true,
            123,
            \Carbon\CarbonImmutable::create(2026, 12, 16, 12, 0, 0)
        );

        $this->assertSame('Wydruk #123/42/2026/12/16', $mail->envelope()->subject);
    }

    public function test_body_can_be_disabled(): void
    {
        $document = new Document();
        $document->forceFill(['filename' => 'report.pdf']);

        $content = (new SendDocumentToPrinter($document, false))->content();

        $this->assertSame('emails.send-document-to-printer-empty', $content->view);
        $this->assertNull($content->html);
    }

    public function test_email_view_renders_without_the_unregistered_mail_namespace(): void
    {
        $html = view('emails.send-document-to-printer', [
            'filename' => 'report.pdf',
            'uploadedAt' => '2026-12-10 12:00:00',
        ])->render();

        $this->assertStringContainsString('report.pdf', $html);
        $this->assertStringContainsString('2026-12-10 12:00:00', $html);
        $this->assertStringNotContainsString('<x-mail::', $html);
    }
}
