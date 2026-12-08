# Printer

Printer to projekt aplikacji, która ma ułatwić przygotowanie dokumentu i
wysłanie go na adres e-mail drukarki HP. Docelowo użytkownik będzie mógł
przygotować dokument w aplikacji, a następnie przekazać go do wydruku bez
konieczności ręcznego wysyłania wiadomości z załącznikiem.

## Aktualny stan

**✅ FAZY 1-6 UKOŃCZONE:**

**Backend (Fazy 1-4):**
- ✅ Faza 1: Infrastruktura & MySQL + SQL scripts
- ✅ Faza 2: API Logowania (Sanctum, tokens, CORS)
- ✅ Faza 3: API Zarządzania dokumentami (CRUD, upload, download)
- ✅ Faza 4: Email integration (wysyłanie do drukarki HP)

**Frontend (Fazy 5-6):**
- ✅ Faza 5: Architektura Angular + Material + Routing + Services
- ✅ Faza 6: Material UI Components (wszystkie komponenty z pełną funkcjonalnością)
  - LoginComponent - Material form z walidacją
  - RegisterComponent - Rejestracja nowych użytkowników
  - DashboardComponent - Material toolbar + sidenav
  - DocumentListComponent - Material table
  - DocumentUploadComponent - Drag & drop upload
  - DocumentPreviewComponent - Szczegóły dokumentu + historia

**Następnie: Faza 7** - Integracja E2E & Testing

Backend API ready na `http://localhost:8000/api`  
Frontend ready na `http://localhost:4200`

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

## Uruchomienie w VS Code

Wymagane są Docker z Docker Compose oraz VS Code z rozszerzeniem **Dev
Containers**.

### Setup

1. Otwórz katalog projektu w VS Code.
2. Wybierz **Dev Containers: Reopen in Container**. VS Code zbuduje obraz
   środowiska, a Docker Compose uruchomi kontener roboczy i MySQL.
3. Przy pierwszym uruchomieniu otwórz terminal w kontenerze i przygotuj backend:

   ```bash
   cd backend
   composer install
   php artisan key:generate
   ```

4. **Inicjalizuj bazę danych** (w nowym terminalu w kontenerze):

   ```bash
   cd backend/database/scripts
   ./run_all.sh
   ```

   Lub zaloguj się do MySQL i uruchom skrypty ręcznie:
   ```bash
   mysql -h mysql -u printer -pprinter_local printer < 001_create_users_table.sql
   mysql -h mysql -u printer -pprinter_local printer < 002_create_documents_table.sql
   mysql -h mysql -u printer -pprinter_local printer < 003_create_document_logs_table.sql
   mysql -h mysql -u printer -pprinter_local printer < init.sql
   ```

5. Uruchom backend:

   ```bash
   cd backend
   php artisan serve --host=0.0.0.0
   ```

   Backend będzie dostępny pod adresem <http://localhost:8000>.

6. Otwórz drugi terminal w kontenerze i zainstaluj frontend oraz Angular Material:

   ```bash
   cd frontend
   npm install
   ng add @angular/material
   npm start -- --host 0.0.0.0
   ```

   Frontend będzie dostępny pod adresem <http://localhost:4200>.

### Weryfikacja

- **Backend**: <http://localhost:8000> - powinna pokazać stronę powitalną Laravel
- **Frontend**: <http://localhost:4200> - powinna pokazać stronę startową Angular
- **Baza danych**: 3 tabele (`users`, `documents`, `document_logs`)

### Zatrzymanie

Zatrzymaj serwery skrótem `Ctrl+C` w odpowiednich terminalach. Aby zatrzymać
kontenery, zamknij środowisko Dev Container w VS Code.

## Fazy Implementacji

| Faza | Status | Opis |
|------|--------|------|
| 1 | ✅ | Infrastruktura & Baza MySQL (SQL scripts) |
| 2 | ✅ | Backend API - Logowanie (Sanctum) |
| 3 | ✅ | Backend API - Zarządzanie dokumentami |
| 4 | ✅ | Backend API - Email do drukarki HP |
| 5 | ✅ | Frontend - Architektura & Material Setup |
| 6 | ✅ | Frontend - Material UI Components |
| 7 | ⏳ | Integracja End-to-End & Testing |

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
