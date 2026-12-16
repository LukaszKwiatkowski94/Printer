<?php

namespace App\Mail;

use App\Models\Document;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class SendDocumentToPrinter extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     */
    public function __construct(
        private Document $document,
        private bool $includeEmailBody = true,
        private ?int $printId = null,
        private ?CarbonImmutable $sentAt = null
    ) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $printId = $this->printId ?? 0;
        $sentAt = $this->sentAt ?? CarbonImmutable::now();

        return new Envelope(
            subject: sprintf(
                'Wydruk #%d/%d/%s/%s/%s',
                $printId,
                $this->document->id,
                $sentAt->format('Y'),
                $sentAt->format('m'),
                $sentAt->format('d')
            ),
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        if (!$this->includeEmailBody) {
            return new Content(view: 'emails.send-document-to-printer-empty');
        }

        return new Content(
            view: 'emails.send-document-to-printer',
            with: [
                'filename' => $this->document->filename,
                'uploadedAt' => $this->document->created_at->format('Y-m-d H:i:s'),
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        if (!Storage::exists($this->document->file_path)) {
            return [];
        }

        return [
            Attachment::fromStorageDisk('local', $this->document->file_path)
                ->as($this->document->filename),
        ];
    }
}
