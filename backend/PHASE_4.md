# Phase 4: Backend - Email Integration (HP Printer)

## Overview

Faza 4 implementuje wysyłanie dokumentów do drukarki HP poprzez email:
- Mail klasa z załącznikiem dokumentu
- Automatyczne logowanie statusu wysyłki
- Obsługa błędów i retry logika
- Konfiguracja SMTP

## Files Created

### Mail Classes
- `app/Mail/SendDocumentToPrinter.php` - Mailable klasa do wysyłania dokumentów z załącznikami

### Controllers
- `app/Http/Controllers/PrinterController.php` - Obsługa wysyłania do drukarki i logów

### Views
- `resources/views/emails/send-document-to-printer.blade.php` - Email template

### Routes
- Updated `routes/api.php` with printer endpoints

## Mail Configuration (`.env`)

Configure SMTP settings for email delivery:

```env
MAIL_MAILER=smtp
MAIL_SCHEME=tls
MAIL_HOST=smtp.mailtrap.io           # Change to your SMTP provider
MAIL_PORT=587
MAIL_USERNAME=your_mailtrap_username # Change to your credentials
MAIL_PASSWORD=your_mailtrap_password # Change to your credentials
MAIL_FROM_ADDRESS="app@printer.local"
MAIL_FROM_NAME="Printer"

# HP Printer email address
HP_PRINTER_EMAIL=printer@hp.local
```

### Recommended Services for Development:
- **Mailtrap.io** - Free email testing (recommended for MVP)
- **Gmail** - Use app-specific password
- **SendGrid** - Production-ready service
- **AWS SES** - Scalable solution

## API Endpoints

### Send Document to Printer
```
POST /api/documents/{id}/print
Authorization: Bearer {token}

Response (200):
{
  "message": "Dokument został wysłany do drukarki",
  "document": {
    "id": 1,
    "user_id": 1,
    "filename": "sample.pdf",
    "file_path": "documents/user_1/sample.pdf",
    "status": "completed",
    "created_at": "2026-12-08T...",
    "updated_at": "2026-12-08T..."
  }
}

Error Response (500):
{
  "error": "Błąd wysyłania dokumentu: {error_message}"
}
```

### Get Document Send Logs
```
GET /api/documents/{id}/logs
Authorization: Bearer {token}

Response (200):
{
  "logs": [
    {
      "id": 1,
      "document_id": 1,
      "status": "sent",
      "sent_at": "2026-12-08T14:30:00Z",
      "error_message": null,
      "created_at": "2026-12-08T14:30:00Z"
    },
    {
      "id": 2,
      "document_id": 1,
      "status": "failed",
      "sent_at": null,
      "error_message": "Connection timeout",
      "created_at": "2026-12-08T14:25:00Z"
    }
  ]
}
```

## Document Status Flow

```
uploaded -> (user clicks print) -> sending -> completed/failed
                                    |
                                    v
                            (save log entry)
```

**Status Values:**
- `uploaded` - Document successfully uploaded
- `completed` - Document successfully sent to printer
- `failed` - Error sending document to printer
- `deleted` - Document has been deleted

## Testing

### Setup Mailtrap (for development)

1. Sign up at https://mailtrap.io
2. Create a demo inbox
3. Copy SMTP credentials from "Show Credentials"
4. Update `.env`:
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=587
MAIL_USERNAME=your_username
MAIL_PASSWORD=your_password
```

### Test API Flow

```bash
# 1. Register user
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "password_confirmation": "password123"
  }'

# 2. Login
RESPONSE=$(curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }')
TOKEN=$(echo $RESPONSE | jq -r '.token')

# 3. Upload document
UPLOAD_RESPONSE=$(curl -X POST http://localhost:8000/api/documents \
  -H "Authorization: Bearer $TOKEN" \
  -F "document=@/path/to/file.pdf")
DOC_ID=$(echo $UPLOAD_RESPONSE | jq -r '.document.id')

# 4. Send to printer
curl -X POST http://localhost:8000/api/documents/$DOC_ID/print \
  -H "Authorization: Bearer $TOKEN"

# 5. Get logs
curl -X GET http://localhost:8000/api/documents/$DOC_ID/logs \
  -H "Authorization: Bearer $TOKEN"
```

## Error Handling

The `SendDocumentToPrinter` Mail class handles:
- Missing file (returns empty attachments)
- Configuration errors (throws Exception)
- Mail delivery failures (caught in controller, logged in DocumentLog)

**All errors are logged in `document_logs` table** for audit trail and debugging.

## Database

Document logs are stored in `document_logs` table:
- `id` - Primary key
- `document_id` - Foreign key to documents table
- `status` - 'sent', 'failed', 'pending'
- `sent_at` - Timestamp when sent successfully
- `error_message` - Error details if failed
- `created_at` - Log entry creation time

## Queuing (Optional)

The `SendDocumentToPrinter` Mailable implements `ShouldQueue` interface.

To enable background job processing:
1. Configure queue driver in `.env`: `QUEUE_CONNECTION=database`
2. Run: `php artisan queue:table` (creates jobs table)
3. Run: `php artisan migrate`
4. Start queue worker: `php artisan queue:work`

Currently queued jobs will be retried automatically if they fail.

## Production Considerations

1. **Email Provider:** Use SendGrid, AWS SES, or Mailgun for production
2. **Queue Processing:** Use `database` or `redis` queue for async sending
3. **Retry Logic:** Implement exponential backoff for failed sends
4. **Monitoring:** Track email delivery status via provider webhooks
5. **Security:** Store sensitive credentials in environment variables
6. **Rate Limiting:** Implement per-user print rate limiting
