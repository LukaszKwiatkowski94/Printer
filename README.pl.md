# Printer

[English / Angielski](README.md)

Printer to aplikacja full-stack do przygotowania dokumentów i wysyłania ich
na skonfigurowane adresy e-mail drukarek.

## Funkcjonalności

- Backend Laravel 12 z uwierzytelnianiem Laravel Sanctum.
- Frontend Angular 21 z Angular Material.
- Przesyłanie, podgląd, pobieranie i usuwanie dokumentów.
- Konfiguracja wielu drukarek przypisanych do użytkownika.
- Osobna treść wiadomości dla każdej drukarki.
- Wybór drukarki i historia wysyłek.
- Interfejs po polsku i po angielsku.

## Adresy lokalne

- Frontend: `http://localhost:4200`
- Backend API: `http://localhost:8000/api`
- Baza danych: MySQL 8

## Wymagania

- PHP 8.2 lub nowsze.
- Composer.
- Node.js 22 i npm.
- Docker oraz Docker Compose.
- Działające konto pocztowe lub serwer SMTP.

## Szybki start

Uruchom usługi Docker Compose:

```bash
docker compose up -d
```

Uruchom backend:

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan serve --host=0.0.0.0
```

Uruchom frontend:

```bash
cd frontend
npm install
npm start -- --host 0.0.0.0
```

## Inicjalizacja bazy danych

Skrypty SQL są dostępne w `backend/database/scripts/`.
Jednorazowo można uruchomić:

```bash
cd backend
php init_db.php
```

`init_db.php` wykonuje wyłącznie skrypty SQL i nie uruchamia migracji Laravel.
Nie gwarantuje pełnego schematu dodanego przez wszystkie migracje.

Migracje Laravel uruchamia się osobno:

```bash
cd backend
php artisan migrate
```

## Ostrzeżenie o migracjach

Istnieją dwa pliki migracji tworzące tę samą tabelę `personal_access_tokens`:

- `2026_11_16_223351_create_personal_access_tokens_table.php`
- `2026_11_16_223357_create_personal_access_tokens_table.php`

Oba pliki mogą próbować utworzyć tę samą tabelę na czystej bazie.
Przed uruchomieniem migracji usuń duplikat lub scal oba migracje.

## Ustawienia drukarek

Każda drukarka ma:

- `name` - nazwę drukarki,
- `email` - adres e-mail,
- `include_email_body` - opcję dołączenia treści wiadomości.

Endpointy:

- `GET /api/user/printer-settings`
- `POST /api/user/printer-settings`
- `PUT /api/user/printer-settings/{printerSetting}`
- `DELETE /api/user/printer-settings/{printerSetting}`

## Wysyłanie dokumentu

Gdy konto ma więcej niż jedną drukarkę, wysyłka musi zawierać:

```json
{
  "printer_setting_id": 1
}
```

Gdy istnieje tylko jedna drukarka, backend może ją wybrać automatycznie.
Wybrane ustawienie musi należeć do zalogowanego użytkownika.

Endpointy wydruku:

- `POST /api/documents/{document}/print`
- `GET /api/documents/{document}/logs`

## API uwierzytelniania i dokumentów

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/documents`
- `POST /api/documents`
- `GET /api/documents/{document}`
- `DELETE /api/documents/{document}`
- `GET /api/documents/{document}/download`

## Tłumaczenia

Pliki językowe znajdują się w:

- `frontend/public/i18n/pl.json`
- `frontend/public/i18n/en.json`

Wybrany język jest zapisywany lokalnie w przeglądarce.

## Testy

Testy backendowe:

```bash
cd backend
php artisan test
```

Test end-to-end:

```bash
cd backend
php e2e_test.php
```

Testy i build frontendu:

```bash
cd frontend
npm test
npm run build
```

## Licencja i zależności zewnętrzne

Kod aplikacji Printer jest objęty licencją MIT. Pełne warunki znajdują się w
[LICENSE](LICENSE).

Zależności zewnętrzne zachowują własne licencje i powiadomienia prawne.
Spis pakietów, licencji i obowiązków dystrybucyjnych znajduje się w
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Przed dystrybucją sprawdź licencje zainstalowanych pakietów i zaktualizuj
powiadomienia po zmianie zależności lub zasobów.

Aplikacja udostępnia te informacje również w menu konta pod pozycją
„Licencje i biblioteki”. Okno pokazuje podsumowanie licencji MIT projektu oraz
linki do licencji i listy zewnętrznych zależności.
