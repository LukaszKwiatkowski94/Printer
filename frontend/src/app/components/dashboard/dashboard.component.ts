import { Component, inject, OnInit, ViewChild } from '@angular/core';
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
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageSwitcherComponent } from '../language-switcher/language-switcher.component';
import { LicensesDialogComponent } from '../licenses-dialog/licenses-dialog.component';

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
    MatSnackBarModule,
    MatDialogModule,
    TranslatePipe,
    LanguageSwitcherComponent
  ],
  template: `
    <mat-toolbar color="primary">
      <button mat-icon-button (click)="sidenav.toggle()" class="menu-button">
        <mat-icon>menu</mat-icon>
      </button>
      <span class="toolbar-title">Printer App</span>
      <span class="spacer"></span>
      <app-language-switcher></app-language-switcher>
      <button mat-icon-button [matMenuTriggerFor]="menu" class="user-menu">
        <mat-icon>account_circle</mat-icon>
      </button>
      <mat-menu #menu="matMenu">
        <button mat-menu-item (click)="openLicenses()">
          <mat-icon>gavel</mat-icon>
          <span>{{ 'licenses.menuItem' | translate }}</span>
        </button>
        <button mat-menu-item (click)="onLogout()">
          <mat-icon>logout</mat-icon>
          <span>{{ 'auth.logout' | translate }}</span>
        </button>
      </mat-menu>
    </mat-toolbar>

    <mat-sidenav-container class="sidenav-container">
      <mat-sidenav #sidenav class="sidenav">
        <mat-nav-list>
          <mat-list-item routerLink="/dashboard/home" routerLinkActive="active" (click)="sidenav.close()">
            <mat-icon matListItemIcon>home</mat-icon>
            <span matListItemTitle>{{ 'dashboard.home' | translate }}</span>
          </mat-list-item>
          <mat-list-item routerLink="/dashboard/documents" routerLinkActive="active" (click)="sidenav.close()">
            <mat-icon matListItemIcon>list</mat-icon>
            <span matListItemTitle>{{ 'dashboard.documents' | translate }}</span>
          </mat-list-item>
          <mat-list-item routerLink="/dashboard/documents/upload" routerLinkActive="active" (click)="sidenav.close()">
            <mat-icon matListItemIcon>upload</mat-icon>
            <span matListItemTitle>{{ 'dashboard.upload' | translate }}</span>
          </mat-list-item>
          <mat-list-item routerLink="/dashboard/documents/scan" routerLinkActive="active" (click)="sidenav.close()">
            <mat-icon matListItemIcon>document_scanner</mat-icon>
            <span matListItemTitle>{{ 'dashboard.scan' | translate }}</span>
          </mat-list-item>
          <mat-list-item routerLink="/dashboard/settings" routerLinkActive="active" (click)="sidenav.close()">
            <mat-icon matListItemIcon>settings</mat-icon>
            <span matListItemTitle>{{ 'dashboard.printerSettings' | translate }}</span>
          </mat-list-item>
          @if (user$ | async; as user) {
            @if (user.is_admin) {
              <mat-list-item routerLink="/dashboard/admin/users" routerLinkActive="active" (click)="sidenav.close()">
                <mat-icon matListItemIcon>admin_panel_settings</mat-icon>
                <span matListItemTitle>Użytkownicy</span>
              </mat-list-item>
            }
          }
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
      min-width: 0;
      min-height: 0;
    }

    .sidenav {
      width: min(250px, 85vw);
    }

    .content {
      flex: 1;
      min-width: 0;
      overflow-y: auto;
      overflow-x: hidden;
    }

    .toolbar-title {
      margin-left: 16px;
      font-weight: 500;
      font-size: 18px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .spacer {
      flex: 1 1 auto;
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
      min-width: 0;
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

    @media (max-width: 600px) {
      .toolbar-title {
        margin-left: 8px;
        font-size: 16px;
      }


      .menu-button {
        margin-right: 0;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  @ViewChild('sidenav') sidenav!: MatSidenav;

  authService = inject(AuthService);
  readonly user$ = this.authService.user$;
  private languageService = inject(LanguageService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  ngOnInit(): void { }

  openLicenses(): void {
    this.dialog.open(LicensesDialogComponent, {
      width: '680px',
      maxWidth: 'calc(100vw - 32px)',
      autoFocus: false
    });
  }

  onLogout(): void {
    const logoutRequest = this.authService.logout();

    void this.router.navigate(['/login']);

    logoutRequest.subscribe({
      next: () => {
        this.snackBar.open(this.languageService.translate('auth.logoutSuccess'), this.languageService.translate('common.close'), { duration: 3000 });
      }
    });
  }
}
