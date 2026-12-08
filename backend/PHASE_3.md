# Phase 3: Backend - Document Management API

## Overview

Faza 3 implementuje pełne API do zarządzania dokumentami:
- Upload dokumentów z walidacją
- Pobieranie listy dokumentów użytkownika
- Pobieranie szczegółów dokumentu
- Pobieranie pliku dokumentu
- Usuwanie dokumentu

## Files Created

### Models
- `app/Models/Document.php` - Model dokumentu z relacjami
- `app/Models/DocumentLog.php` - Model logu wysyłki dokumentu

### Controllers
- `app/Http/Controllers/DocumentController.php` - CRUD operacje na dokumentach

### Request Classes
- `app/Http/Requests/StoreDocumentRequest.php` - Walidacja uploadu

### Routes
- Updated `routes/api.php` with document endpoints

## Database Setup

Przed użyciem API, należy utworzyć tabele dla dokumentów. Wykonaj SQL scripts:

```bash
# Option 1: Using MySQL client directly
cd backend/database/scripts
mysql -h mysql -u printer -pprinter_local printer < 002_create_documents_table.sql
mysql -h mysql -u printer -pprinter_local printer < 003_create_document_logs_table.sql

# Option 2: Using docker exec
docker exec -it printer-mysql bash -c "cd /workspaces/printer/backend/database/scripts && mysql -u printer -pprinter_local printer < 002_create_documents_table.sql"
```

## API Endpoints

### Upload Document
```
POST /api/documents
Authorization: Bearer {token}
Content-Type: multipart/form-data

Body:
- document: file (PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX - max 10MB)

Response (201):
{
  "message": "Dokument został przesłany pomyślnie",
  "document": {
    "id": 1,
    "user_id": 1,
    "filename": "sample.pdf",
    "file_path": "documents/user_1/sample.pdf",
    "status": "uploaded",
    "created_at": "2026-12-08T...",
    "updated_at": "2026-12-08T..."
  }
}
```

### Get All Documents
```
GET /api/documents
Authorization: Bearer {token}

Response (200):
{
  "documents": [
    {
      "id": 1,
      "user_id": 1,
      "filename": "sample.pdf",
      "file_path": "documents/user_1/sample.pdf",
      "status": "uploaded",
      "created_at": "2026-12-08T...",
      "updated_at": "2026-12-08T...",
      "logs": []
    }
  ]
}
```

### Get Document Details
```
GET /api/documents/{id}
Authorization: Bearer {token}

Response (200):
{
  "document": {
    "id": 1,
    "user_id": 1,
    "filename": "sample.pdf",
    "file_path": "documents/user_1/sample.pdf",
    "status": "uploaded",
    "created_at": "2026-12-08T...",
    "updated_at": "2026-12-08T...",
    "logs": [
      {
        "id": 1,
        "document_id": 1,
        "status": "sent",
        "sent_at": "2026-12-08T...",
        "error_message": null,
        "created_at": "2026-12-08T..."
      }
    ]
  }
}
```

### Download Document
```
GET /api/documents/{id}/download
Authorization: Bearer {token}

Response: File download
```

### Delete Document
```
DELETE /api/documents/{id}
Authorization: Bearer {token}

Response (200):
{
  "message": "Dokument został usunięty"
}
```

## File Storage

Dokumenty są przechowywane w `storage/app/documents/user_{user_id}/`

Struktura:
```
storage/app/
├── documents/
│   ├── user_1/
│   │   ├── sample.pdf
│   │   └── report.pdf
│   ├── user_2/
│   │   └── invoice.pdf
```

## Validation Rules

### StoreDocumentRequest
- `document` (required, file)
  - Accepted formats: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX
  - Max size: 10 MB

## Security

- All endpoints are protected with `auth:sanctum` middleware
- Users can only access their own documents
- Files are stored outside web root for security
- Authorization checks in DocumentController methods

## Testing

```bash
# Start backend server
php artisan serve --host=0.0.0.0

# Test register
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "password_confirmation": "password123"
  }'

# Test login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'

# Test upload document (replace TOKEN with actual token)
curl -X POST http://localhost:8000/api/documents \
  -H "Authorization: Bearer TOKEN" \
  -F "document=@/path/to/file.pdf"
```
