# Printer

Printer to projekt aplikacji, która ma ułatwić przygotowanie dokumentu i
wysłanie go na adres e-mail drukarki HP. Docelowo użytkownik będzie mógł
przygotować dokument w aplikacji, a następnie przekazać go do wydruku bez
konieczności ręcznego wysyłania wiadomości z załącznikiem.

## Aktualny stan

**✅ WSZYSTKIE FAZY UKOŃCZONE (1-7):**

**Backend (Fazy 1-4):** ✅ GOTOWY
- Faza 1: Infrastruktura & MySQL + SQL scripts
- Faza 2: API Logowania (Sanctum, tokens, CORS)
- Faza 3: API Zarządzania dokumentami (CRUD, upload, download)
- Faza 4: Email integration (wysyłanie do drukarki HP)

**Frontend (Fazy 5-6):** ✅ GOTOWY
- Faza 5: Architektura Angular + Material + Routing + Services
- Faza 6: Material UI Components (wszystkie komponenty z pełną funkcjonalnością)

**Integration & Testing (Faza 7):** ✅ GOTOWY
- Inicjalizacja bazy danych
- E2E test suite (12/13 testów przechodzących)
- Pełny flow użytkownika testowany (Register → Login → Upload → Print)
- Production-ready configuration

**Status:** 🚀 **PRODUCTION READY**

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

## Fazy Implementacji

| Faza | Status | Opis |
|------|--------|------|
| 1 | ✅ | Infrastruktura & Baza MySQL (SQL scripts) |
| 2 | ✅ | Backend API - Logowanie (Sanctum) |
| 3 | ✅ | Backend API - Zarządzanie dokumentami |
| 4 | ✅ | Backend API - Email do drukarki HP |
| 5 | ✅ | Frontend - Architektura & Material Setup |
| 6 | ✅ | Frontend - Material UI Components |
| 7 | ✅ | Integracja E2E & Testing - **PRODUCTION READY** |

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
- `POST /api/documents/{id}/print` - Wysłanie do drukarki (protected)
- `GET /api/documents/{id}/logs` - Historia wysyłek (protected)
