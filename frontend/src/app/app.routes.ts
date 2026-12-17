import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './guards/auth.guard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
    },
    {
        path: 'login',
        loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent)
    },
    {
        path: 'register',
        loadComponent: () => import('./components/register/register.component').then(m => m.RegisterComponent)
    },
    {
        path: 'dashboard',
        canActivate: [authGuard],
        loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
        children: [
            {
                path: '',
                redirectTo: 'home',
                pathMatch: 'full'
            },
            {
                path: 'home',
                loadComponent: () => import('./components/dashboard-home/dashboard-home.component').then(m => m.DashboardHomeComponent)
            },
            {
                path: 'documents',
                loadComponent: () => import('./components/document-list/document-list.component').then(m => m.DocumentListComponent)
            },
            {
                path: 'documents/upload',
                loadComponent: () => import('./components/document-upload/document-upload.component').then(m => m.DocumentUploadComponent)
            },
            {
                path: 'documents/scan',
                loadComponent: () => import('./components/document-scan/document-scan.component').then(m => m.DocumentScanComponent)
            },
            {
                path: 'settings',
                loadComponent: () => import('./components/printer-settings/printer-settings.component').then(m => m.PrinterSettingsComponent)
            },
            {
                path: 'documents/:id',
                loadComponent: () => import('./components/document-preview/document-preview.component').then(m => m.DocumentPreviewComponent)
            },
            {
                path: 'admin/users',
                canActivate: [adminGuard],
                loadComponent: () => import('./components/admin-users/admin-users.component').then(m => m.AdminUsersComponent)
            }
        ]
    },
    {
        path: '**',
        redirectTo: 'login'
    }
];
