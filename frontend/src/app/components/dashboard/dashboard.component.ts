import { Component, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, Router } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule, MatSidenav } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [
        CommonModule,
        RouterOutlet,
        RouterLink,
        MatToolbarModule,
        MatSidenavModule,
        MatListModule,
        MatIconModule,
        MatButtonModule,
        MatMenuModule,
        MatDividerModule,
        MatSnackBarModule
    ],
    template: `
    <mat-toolbar color="primary">
      <button mat-icon-button (click)="sidenav.toggle()" class="menu-button">
        <mat-icon>menu</mat-icon>
      </button>
      <span class="toolbar-title">Printer App</span>
      <span class="spacer"></span>
      <span class="user-info">{{ (authService.user$ | async)?.name }}</span>
      <button mat-icon-button [matMenuTriggerFor]="menu" class="user-menu">
        <mat-icon>account_circle</mat-icon>
      </button>
      <mat-menu #menu="matMenu">
        <button mat-menu-item (click)="onLogout()">
          <mat-icon>logout</mat-icon>
          <span>Wyloguj się</span>
        </button>
      </mat-menu>
    </mat-toolbar>

    <mat-sidenav-container class="sidenav-container">
      <mat-sidenav #sidenav class="sidenav">
        <mat-nav-list>
          <mat-list-item routerLink="/dashboard/documents" routerLinkActive="active" (click)="sidenav.close()">
            <mat-icon matListItemIcon>list</mat-icon>
            <span matListItemTitle>Moje dokumenty</span>
          </mat-list-item>
          <mat-list-item routerLink="/dashboard/documents/upload" routerLinkActive="active" (click)="sidenav.close()">
            <mat-icon matListItemIcon>upload</mat-icon>
            <span matListItemTitle>Prześlij dokument</span>
          </mat-list-item>
          <mat-divider></mat-divider>
          <mat-list-item (click)="onLogout()">
            <mat-icon matListItemIcon>logout</mat-icon>
            <span matListItemTitle>Wyloguj się</span>
          </mat-list-item>
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content class="content">
        <div class="dashboard-content">
          <router-outlet></router-outlet>
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
    styles: [`
    :host {
      display: flex;
      flex-direction: column;
      height: 100vh;
    }

    .sidenav-container {
      flex: 1;
      display: flex;
    }

    .sidenav {
      width: 250px;
    }

    .content {
      flex: 1;
      overflow-y: auto;
    }

    .toolbar-title {
      margin-left: 16px;
      font-weight: 500;
      font-size: 18px;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .user-info {
      margin-right: 16px;
      font-size: 14px;
    }

    .menu-button {
      margin-right: 8px;
    }

    .user-menu {
      margin-left: 8px;
    }

    .dashboard-content {
      max-width: 1400px;
      margin: 0 auto;
      width: 100%;
    }

    mat-nav-list {
      padding: 0;
    }

    mat-list-item {
      cursor: pointer;
    }

    mat-list-item.active {
      background-color: rgba(63, 81, 181, 0.1);
      color: #3f51b5;
    }
  `]
})
export class DashboardComponent {
    @ViewChild('sidenav') sidenav!: MatSidenav;

    authService = inject(AuthService);
    private router = inject(Router);
    private snackBar = inject(MatSnackBar);

    onLogout(): void {
        this.authService.logout().subscribe({
            next: () => {
                this.snackBar.open('Wylogowano pomyślnie', 'Zamknij', { duration: 3000 });
                this.router.navigate(['/login']);
            }
        });
    }
}
