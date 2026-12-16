# Printer

[Polski / Polish](README.pl.md)

Printer is a full-stack application for preparing documents and sending them by
email to configured printer addresses.

## Features

- Laravel 12 backend API with Sanctum authentication.
- Angular 21 frontend with Material components.
- Document upload, preview, download, and deletion.
- Printer settings with separate names, email addresses, and email-body options.
- Printer selection and sending history.
- English and Polish interface translations.

## Service URLs

- Frontend: `http://localhost:4200`
- Backend API: `http://localhost:8000/api`
- MySQL database: `printer`

## Requirements

- PHP 8.2 or newer.
- Composer.
- Node.js 22 and npm.
- Docker with Docker Compose.
- A configured mail transport for real delivery.

## Quick Start

Start MySQL and the workspace:

```bash
docker compose up -d
```

Start the backend:

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan serve --host=0.0.0.0
```

Start the frontend:

```bash
cd frontend
npm install
npm start -- --host 0.0.0.0
```

## Database Initialization

The repository contains standalone SQL initialization scripts in
`backend/database/scripts/` and Laravel migrations in
`backend/database/migrations/`.

Run the standalone initializer once:

```bash
cd backend
php init_db.php
```

`init_db.php` executes SQL scripts only. It does not run Laravel migrations
and does not provide a complete migration state for every table.

For the migration-managed schema, run:

```bash
cd backend
php artisan migrate
```

## Migration Warning

Two migrations create the `personal_access_tokens` table:

- `2026_11_16_223351_create_personal_access_tokens_table.php`
- `2026_11_16_223357_create_personal_access_tokens_table.php`

Running both against a new database can attempt to create the same table twice.
Resolve the duplicate migration before running a clean migration setup.

## Printer Settings

Each printer setting contains:

- `name` - display name.
- `email` - printer email address.
- `include_email_body` - include email body in the message.

Printer settings are managed through:

- `GET /api/user/printer-settings`
- `POST /api/user/printer-settings`
- `PUT /api/user/printer-settings/{printerSetting}`
- `DELETE /api/user/printer-settings/{printerSetting}`

## Printing

With multiple printer settings, the print request must contain:

```json
{
  "printer_setting_id": 1
}
```

When one printer setting exists, the backend selects it automatically.
The selected setting must belong to the authenticated user.

Print log API:

- `POST /api/documents/{document}/print`
- `GET /api/documents/{document}/logs`

## Internationalization

Frontend translations are stored in:

- `frontend/public/i18n/en.json`
- `frontend/public/i18n/pl.json`

The selected language is stored in browser `localStorage`.

## Testing

Run Laravel tests:

```bash
cd backend
php artisan test
```

Run the standalone E2E script while the backend is available:

```bash
cd backend
php e2e_test.php
```

Run frontend tests and build:

```bash
cd frontend
npm test
npm run build
```

## License and Third-Party Notices

The Printer application source is licensed under the MIT License. The full terms
are in [LICENSE](LICENSE).

Third-party software retains its own licenses and notices. The package inventory,
license groups, and redistribution obligations are described in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Before redistribution, review installed package license files and rebuild the
notices whenever dependencies or bundled assets change.

The application also exposes this information from the user account menu under
"Licenses and libraries". The dialog contains the MIT license summary and links
to the project license and third-party notices.
