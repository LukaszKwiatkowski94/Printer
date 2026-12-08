# Faza 6: Frontend - Material UI Components

## Podsumowanie

Implementacja wszystkich komponentów UI przy użyciu Angular Material v21. Wszystkie komponenty są w pełni funkcjonalne i gotowe do integracji z backendem.

## Komponenty

### 1. LoginComponent
Formularz logowania użytkownika.

**Plik:** `src/app/components/login/login.component.ts`

**Funkcje:**
- Material form field z walidacją email i hasła
- Walidacja po stronie klienta (required, email format)
- Gradient background (purple)
- Loading state z ButtonState
- Obsługa błędów z snackbarem
- Link do rejestracji
- Responsive card layout

**Routing:** `GET /login` (public)

**API Call:** `POST /api/auth/login`
- Request: `{ email: string, password: string }`
- Response: `{ message: string, user: User, token: string }`

**Obsługa Błędów:**
- Błędne dane logowania: wyświetla komunikat z backendu
- Połączenie: snackbar z informacją o błędzie

---

### 2. RegisterComponent
Formularz rejestracji nowego użytkownika.

**Plik:** `src/app/components/register/register.component.ts`

**Funkcje:**
- Material form fields: imię, email, hasło, potwierdzenie hasła
- Walidacja na:
  - Wymagane pola
  - Email format
  - Hasło min 8 znaków
- Gradient background
- Loading state
- Obsługa błędów (Email exists check)
- Link do logowania
- Responsive layout

**Routing:** `GET /register` (public)

**API Call:** `POST /api/auth/register`
- Request: `{ name: string, email: string, password: string, password_confirmation: string }`
- Response: `{ message: string, user: User, token: string }`

**Obsługa Błędów:**
- Email już istnieje: wyświetla komunikat z backendu
- Walidacja hasła: komunikaty na formularzu

---

### 3. DashboardComponent
Layout główny aplikacji dla zalogowanych użytkowników.

**Plik:** `src/app/components/dashboard/dashboard.component.ts`

**Funkcje:**
- Material toolbar:
  - Toggle button dla sidenava
  - App title
  - Nazwa zalogowanego użytkownika
  - User menu button
- Material menu (user menu):
  - Logout button
- Material sidenav:
  - Navigation do dokumentów
  - Upload dokumentu
  - Logout option
- Active route highlighting
- RouterOutlet dla child components
- Full height layout (100vh)

**Child Routes:**
- `/dashboard/documents` → DocumentListComponent
- `/dashboard/documents/upload` → DocumentUploadComponent
- `/dashboard/documents/:id` → DocumentPreviewComponent

**Funkcje:**
- `onLogout()`: Wylogowanie użytkownika
- Zamknięcie sidenava po navigacji (na mobile)

---

### 4. DocumentListComponent
Lista wszystkich dokumentów zalogowanego użytkownika.

**Plik:** `src/app/components/document-list/document-list.component.ts`

**Funcje:**
- Material Table z kolumnami:
  - Nazwa pliku
  - Status (color-coded chips)
  - Data przesłania
  - Akcje
- Status colors:
  - Blue (#e3f2fd) - Uploaded
  - Green (#e8f5e9) - Completed
  - Red (#ffebee) - Failed
- Action buttons (z tooltips):
  - Preview (visibility icon) - przejście do szczegółów
  - Download (download icon)
  - Print (print icon) - wysłanie do drukarki
  - Delete (delete icon) - usunięcie dokumentu
- Empty state: "Brak dokumentów"
- Loading spinner
- Auto-refresh po akcjach

**Routing:** `GET /dashboard/documents` (protected)

**API Calls:**
1. `GET /api/documents` - Załadowanie listy
2. `POST /api/documents/{id}/print` - Wysłanie do drukarki
3. `DELETE /api/documents/{id}` - Usunięcie

---

### 5. DocumentUploadComponent
Formularz do przesyłania nowych dokumentów.

**Plik:** `src/app/components/document-upload/document-upload.component.ts`

**Funkcje:**
- Drag & drop zone:
  - Przeciągnij plik tutaj
  - Visual feedback (hover state)
  - Aktywny stan podczas przeciągania
- File input alternative:
  - "Wybierz plik" button
  - Hidden native input
- Walidacja pliku:
  - Obsługiwane formaty: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX
  - Max 10MB
  - Błędy wyświetlane w snackbar
- File info display:
  - Nazwa pliku
  - Rozmiar w MB
  - Clear button
- Upload progress:
  - Loading spinner
  - "Przesyłanie..." text
- Action buttons:
  - Prześlij dokument
  - Anuluj
- Redirect do listy dokumentów po przesłaniu

**Routing:** `GET /dashboard/documents/upload` (protected)

**API Call:** `POST /api/documents` (multipart/form-data)
- Request: FormData z file
- Response: `{ message: string, document: Document }`

---

### 6. DocumentPreviewComponent
Szczegóły dokumentu z historią wysyłek.

**Plik:** `src/app/components/document-preview/document-preview.component.ts`

**Funkcje:**
- Back button do listy dokumentów
- Document info card:
  - Nazwa pliku
  - Status (color-coded chip)
  - Data przesłania
  - Data ostatniej aktualizacji
- Action buttons:
  - Pobierz (download)
  - Wydrukuj (print)
  - Usuń (delete)
- Historia wysyłek (MatList):
  - Wyświetla wszystkie wysyłki
  - Status z ikoną:
    - ✓ Wysłany pomyślnie (green)
    - ✗ Błąd wysyłania (red)
    - ⏱ Oczekuje (orange)
  - Timestamp dla każdej wysyłki
  - Error message (jeśli wysyłka failed)
- Loading state
- Error handling

**Routing:** `GET /dashboard/documents/:id` (protected)

**API Calls:**
1. `GET /api/documents/{id}` - Załadowanie dokumentu
2. `GET /api/documents/{id}/logs` - Historia wysyłek
3. `POST /api/documents/{id}/print` - Wysłanie do drukarki
4. `DELETE /api/documents/{id}` - Usunięcie

---

## Material Components Użyte

| Component | Use Case |
|-----------|----------|
| MatFormFieldModule | Pola formularza (email, password) |
| MatInputModule | Input fields |
| MatButtonModule | Buttons (raised, stroked, icon) |
| MatCardModule | Card containers |
| MatToolbarModule | Top navigation bar |
| MatSidenavModule | Responsive sidebar |
| MatListModule | Navigation lists |
| MatTableModule | Document table |
| MatIconModule | Material Icons (24px default) |
| MatProgressSpinnerModule | Loading indicators |
| MatProgressBarModule | Upload progress |
| MatSnackBarModule | Toast notifications |
| MatChipsModule | Status badges |
| MatPaginatorModule | Table pagination (future) |
| MatTooltipModule | Hover tooltips |
| MatMenuModule | Dropdown menus |
| MatDividerModule | Visual separators |

---

## Styl & Responsive Design

**Kolory:**
- Primary: #3f51b5 (Indigo)
- Accent: #ff4081 (Pink)
- Gradients: Purple gradients na login/register
- Status colors: Blue/Green/Red dla statusów

**Typography:**
- Font family: Roboto (Material default)
- Utility classes w `styles.css`:
  - Spacing: `m-*`, `p-*` (margin, padding)
  - Flexbox: `flex-*`, `gap-*`
  - Width/Height: `w-100`, `h-100`
  - Text: `text-center`, `text-right`

**Responsiveness:**
- Material components auto-responsive
- Sidenav: Toggle button na mobile
- Table: Horizontal scroll na mobile
- Forms: 100% width na mobile
- Max-widths dla content areas

---

## Walidacja Formularza

**Login:**
- Email: required, email format
- Password: required

**Register:**
- Name: required
- Email: required, email format
- Password: required, min 8 chars
- Password Confirmation: required

**Upload:**
- File: required
- Format: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX
- Size: max 10MB

---

## Obsługa Błędów

**Błędy API:**
- Wyświetlane w snackbar (5 sekundy)
- Kolory: default = info, warn = warning
- Automatyczne zamknięcie lub button close

**Walidacja:**
- Błędy inline (pod polami formularza)
- Polski tekst błędów
- Dynamiczne aktualizowanie

**Network:**
- Timeout: obsłużony przez HTTP interceptor
- 401 Unauthorized: redirect na login
- Inne błędy: snackbar notification

---

## Testowanie Komponenty

### Login
```
1. Otwórz http://localhost:4200/login
2. Wpisz email i hasło
3. Kliknij "Zaloguj się"
4. Powinien redirect na /dashboard
```

### Register
```
1. Otwórz http://localhost:4200/register
2. Wypełnij formularz
3. Kliknij "Zarejestruj się"
4. Powinien redirect na /dashboard
```

### Dashboard
```
1. Zaloguj się
2. Powinnaś zobaczyć toolbar i sidenav
3. Kliknij "Moje dokumenty" - DocumentListComponent
4. Kliknij "Prześlij dokument" - DocumentUploadComponent
```

### Upload
```
1. Zaloguj się i przejdź do uploadu
2. Przeciągnij plik (lub kliknij "Wybierz plik")
3. Kliknij "Prześlij dokument"
4. Powinien redirect na listę
```

### Lista Dokumentów
```
1. Prześlij dokument (lub jeśli już są)
2. Powinnaś zobaczyć tabelę z dokumentami
3. Kliknij preview (eye icon) - DocumentPreviewComponent
4. Kliknij download/print/delete
```

### Preview
```
1. Kliknij preview z listy
2. Powinnaś zobaczyć szczegóły dokumentu
3. Sprawdź "Historia wysyłek"
4. Kliknij "Wydrukuj" - wysłanie do drukarki
```

---

## Następna Faza: Phase 7

**Integracja End-to-End & Testing:**
- Uruchomienie MySQL i SQL scripts
- Uruchomienie backendU i frontendu
- Testowanie pełnego flow'u: Register → Login → Upload → Print
- Unit tests dla services
- Integration tests dla API
- Production build

