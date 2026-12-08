# Phase 5: Frontend - Architektura, Routing & Material Setup

## Overview

Faza 5 implementuje architekturę frontendową z Angular Material:
- Instalacja Angular Material v21
- TypeScript modele dla Auth i Documents
- Serwisy dla komunikacji z API
- HTTP Interceptor dla automatycznego tokena
- Auth Guard do ochrony tras
- Routing z lazy loading
- Material theme i global styles

## Installed Packages

```bash
npm install @angular/material@21 @angular/cdk@21 --legacy-peer-deps
```

## Directory Structure

```
src/app/
├── models/
│   ├── auth.model.ts       # User, AuthResponse, LoginRequest, RegisterRequest
│   └── document.model.ts   # Document, DocumentLog, DocumentResponse
├── services/
│   ├── auth.service.ts     # Login, register, logout, token management
│   └── document.service.ts # CRUD operations, upload, download
├── interceptors/
│   └── auth.interceptor.ts # Automatically add Bearer token to requests
├── guards/
│   └── auth.guard.ts       # Protect routes from unauthorized access
├── components/
│   ├── login/              # Phase 6
│   ├── register/           # Phase 6
│   ├── dashboard/          # Phase 6
│   ├── document-list/      # Phase 6
│   ├── document-upload/    # Phase 6
│   ├── document-preview/   # Phase 6
│   └── print-confirmation/ # Phase 6 (optional)
├── app.routes.ts           # Routing with guards and lazy loading
├── app.config.ts           # Application configuration with providers
└── styles.css              # Material theme + global utilities
```

## Models (TypeScript Interfaces)

### Auth Model
```typescript
interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}
```

### Document Model
```typescript
interface Document {
  id: number;
  user_id: number;
  filename: string;
  file_path: string;
  status: 'uploaded' | 'printing' | 'completed' | 'failed' | 'deleted';
  created_at: string;
  updated_at: string;
  logs?: DocumentLog[];
}

interface DocumentLog {
  id: number;
  document_id: number;
  status: 'sent' | 'failed' | 'pending';
  sent_at: string | null;
  error_message: string | null;
  created_at: string;
}
```

## Services

### AuthService
```typescript
// Key methods:
register(data: RegisterRequest): Observable<AuthResponse>
login(data: LoginRequest): Observable<AuthResponse>
me(): Observable<{ user: User }>
logout(): Observable<{ message: string }>
getToken(): string | null
isAuthenticated(): boolean
```

**Features:**
- Stores token in localStorage
- Provides observable streams for components (user$, isAuthenticated$)
- Auto-checks auth on service init

### DocumentService
```typescript
// Key methods:
getDocuments(): Observable<{ documents: Document[] }>
getDocument(id: number): Observable<{ document: Document }>
uploadDocument(file: File): Observable<...>
deleteDocument(id: number): Observable<{ message: string }>
downloadDocument(id: number, filename: string): void
sendToPrinter(id: number): Observable<{ message: string; document: Document }>
getDocumentLogs(id: number): Observable<{ logs: DocumentLog[] }>
```

## HTTP Interceptor

Automatically adds Bearer token to all requests:
```
Authorization: Bearer {token}
```

Also handles 401 Unauthorized responses by logging out user and redirecting to login.

## Auth Guard

Protects routes from unauthorized access:
```typescript
@Component({
  path: 'dashboard',
  canActivate: [authGuard],
  ...
})
```

## Routing Structure

```
/                 -> Redirect to /dashboard
/login            -> LoginComponent (public)
/register         -> RegisterComponent (public)
/dashboard        -> DashboardComponent (protected)
  /documents      -> DocumentListComponent
  /documents/upload -> DocumentUploadComponent
  /documents/:id  -> DocumentPreviewComponent
```

## Material Theme

Using Material's indigo-pink theme with custom global styles:
- CSS utilities (m-*, p-*, gap-*, flex-*, etc.)
- Global Material theme
- Responsive design ready

## Application Configuration (app.config.ts)

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAnimations(),           // Required for Material animations
    provideHttpClient(...),        // HTTP client
    HTTP_INTERCEPTORS,             // Auth interceptor
    MatNativeDateModule            // Material date support
  ]
};
```

## Setup & Running

```bash
# Install dependencies
cd frontend
npm install

# Start development server
npm start

# Server runs on http://localhost:4200
```

## Component Hierarchy (Phase 5 Placeholders)

All components are created as standalone with placeholder templates.
Actual implementation (Material forms, tables, dialogs, etc.) will be in Phase 6.

## Testing API Connectivity

The services are ready to communicate with the backend API at:
```
http://localhost:8000/api
```

Ensure backend is running before testing:
```bash
# Terminal 1 - Backend
cd backend && php artisan serve --host=0.0.0.0

# Terminal 2 - Frontend
cd frontend && npm start
```

## Next Steps

**Phase 6:** Create Material UI components:
- LoginComponent with Material forms
- RegisterComponent with Material forms
- DashboardComponent with Material toolbar and sidenav
- DocumentListComponent with MatTable
- DocumentUploadComponent with file input
- DocumentPreviewComponent with PDF viewer
- PrintConfirmationComponent with Material dialog
