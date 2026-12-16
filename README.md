# Printer

Printer to projekt aplikacji, która ma ułatwić przygotowanie dokumentu i
wysłanie go na adres e-mail drukarki (Printer Email), jeśli urządzenie lub
dostawca taką usługę udostępnia. Docelowo użytkownik będzie mógł
przygotować dokument w aplikacji, a następnie przekazać go do wydruku bez
konieczności ręcznego wysyłania wiadomości z załącznikiem.

## Funkcjonalności

- Backend API w Laravel 12: uwierzytelnianie i zarządzanie dokumentami.
- Frontend w Angular 21: logowanie, przesyłanie, przeglądanie i obsługa dokumentów.
- Wysyłanie dokumentów na adres e-mail drukarki (Printer Email).
- Testy end-to-end dostępne w `backend/e2e_test.php`.

Backend API: `http://localhost:8000/api`  
Frontend: `http://localhost:4200`  
Database: MySQL 8 (printer) - 12 tables  
Test Users: test@example.com, admin@example.com

## Technologie i struktura

- `frontend/` — aplikacja Angular 21 z Material Design.
- `backend/` — aplikacja Laravel 12, uruchamiana na PHP 8.2 lub nowszym.
- `compose.yaml` — kontener roboczy oraz baza MySQL 8.
- `.devcontainer/` — konfiguracja środowiska VS Code Dev Containers; obraz
  zawiera PHP 8.3, Composer i Node.js 22.

**Baza danych:**
- MySQL 8 (z Docker Compose)
- SQL scripts w `backend/database/scripts/` (bez ORM/migrations)
- Skrypt inicjalizacyjny: `backend/database/scripts/run_all.sh`

## Uruchomienie

### Szybki start (wszystko jest już uruchomione)

#### Backend (Terminal 1)
```bash
cd backend
php artisan serve --host=0.0.0.0
```
✓ http://localhost:8000

#### Frontend (Terminal 2)
```bash
cd frontend
npm start -- --host 0.0.0.0
```
✓ http://localhost:4200

#### Inicjalizacja bazy danych (Terminal 3 - jednorazowo)
```bash
cd backend
php init_db.php
```

### Testowanie E2E
```bash
cd backend
php e2e_test.php
```

### Testowe konta
- Email: `test@example.com` / Hasło: `password`
- Email: `admin@example.com` / Hasło: `password`

## API Endpoints (Ready)

**Auth:**
- `POST /api/auth/register` - Rejestracja
- `POST /api/auth/login` - Logowanie
- `GET /api/auth/me` - Dane użytkownika (protected)
- `POST /api/auth/logout` - Wylogowanie (protected)

**Documents:**
- `GET /api/documents` - Lista dokumentów (protected)
- `POST /api/documents` - Upload dokumentu (protected)
- `GET /api/documents/{id}` - Szczegóły dokumentu (protected)
- `DELETE /api/documents/{id}` - Usunięcie (protected)
- `GET /api/documents/{id}/download` - Pobieranie pliku (protected)

**Printer:**
- `GET /api/user/printer-settings` - Ustawienia adresów drukarki i treści maila (protected)
- `PUT /api/user/printer-settings` - Aktualizacja ustawień drukarki (protected)
- `POST /api/documents/{id}/print` - Wysłanie do drukarki. Przy wielu adresach wymagane jest `printer_email`; przy jednym adresie jest wybierany automatycznie (protected)
- `GET /api/documents/{id}/logs` - Historia wysyłek (protected)
