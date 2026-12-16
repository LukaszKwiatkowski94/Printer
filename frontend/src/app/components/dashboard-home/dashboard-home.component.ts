import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { AuthService } from '../../services/auth.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
    selector: 'app-dashboard-home',
    standalone: true,
    imports: [AsyncPipe, RouterLink, MatButtonModule, MatIconModule, MatCardModule, TranslatePipe],
    template: `
    <div class="home-container">
      <header class="welcome">
        <span class="welcome-label">{{ 'dashboard.home' | translate }}</span>
        <h1>{{ 'dashboard.welcome' | translate:{name: (authService.user$ | async)?.name || ('auth.user' | translate)} }}</h1>
        <p>{{ 'dashboard.welcomeDescription' | translate }}</p>
      </header>

      <section class="quick-actions" [attr.aria-label]="'dashboard.quickActions' | translate">
        <a mat-card routerLink="/dashboard/documents" class="action-card">
          <mat-card-content>
            <mat-icon>list</mat-icon>
            <div>
              <h2>{{ 'dashboard.documents' | translate }}</h2>
              <p>{{ 'dashboard.documentsDescription' | translate }}</p>
            </div>
            <mat-icon class="arrow">arrow_forward</mat-icon>
          </mat-card-content>
        </a>

        <a mat-card routerLink="/dashboard/documents/upload" class="action-card">
          <mat-card-content>
            <mat-icon>upload</mat-icon>
            <div>
              <h2>{{ 'dashboard.upload' | translate }}</h2>
              <p>{{ 'dashboard.uploadDescription' | translate }}</p>
            </div>
            <mat-icon class="arrow">arrow_forward</mat-icon>
          </mat-card-content>
        </a>

        <a mat-card routerLink="/dashboard/documents/scan" class="action-card">
          <mat-card-content>
            <mat-icon>document_scanner</mat-icon>
            <div>
              <h2>{{ 'dashboard.scan' | translate }}</h2>
              <p>{{ 'dashboard.scanDescription' | translate }}</p>
            </div>
            <mat-icon class="arrow">arrow_forward</mat-icon>
          </mat-card-content>
        </a>

        <a mat-card routerLink="/dashboard/settings" class="action-card">
          <mat-card-content>
            <mat-icon>settings</mat-icon>
            <div>
              <h2>{{ 'dashboard.printerSettings' | translate }}</h2>
              <p>{{ 'dashboard.printerSettingsDescription' | translate }}</p>
            </div>
            <mat-icon class="arrow">arrow_forward</mat-icon>
          </mat-card-content>
        </a>
      </section>
    </div>
  `,
    styles: [`
    :host { display: block; }
    .home-container { max-width: 1120px; margin: 0 auto; padding: 32px 24px; }
    .welcome { margin-bottom: 28px; }
    .welcome-label { color: #00695c; font-size: 13px; font-weight: 700; text-transform: uppercase; }
    h1 { margin: 6px 0 8px; font-size: clamp(28px, 5vw, 42px); line-height: 1.1; letter-spacing: 0; }
    .welcome p { margin: 0; color: #607d8b; font-size: 16px; }
    .quick-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; width: 100%; }
    .action-card { width: 100%; min-width: 0; box-sizing: border-box; color: inherit; text-decoration: none; cursor: pointer; border: 1px solid #dfe7e7; border-radius: 8px; }
    .action-card mat-card-content { min-height: 100px; display: grid; grid-template-columns: 48px minmax(0, 1fr) 24px; align-items: center; gap: 16px; padding: 16px 20px; box-sizing: border-box; }
    .action-card > mat-card-content > mat-icon:first-child { width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box; border-radius: 8px; background: #e8f5f2; color: #00695c; font-size: 24px; line-height: 24px; }
    .action-card h2 { margin: 0 0 4px; font-size: 17px; line-height: 1.2; letter-spacing: 0; }
    .action-card p { margin: 0; color: #607d8b; line-height: 1.4; }
    .arrow { color: #90a4ae; }
    @media (max-width: 700px) {
      .home-container { width: 100%; box-sizing: border-box; padding: 24px 16px; }
      .quick-actions { grid-template-columns: minmax(0, 1fr); gap: 12px; }
      .action-card mat-card-content { min-height: 88px; grid-template-columns: 44px minmax(0, 1fr) 16px; gap: 12px; padding: 12px 16px; box-sizing: border-box; }
      .action-card > mat-card-content > mat-icon:first-child { width: 44px; height: 44px; padding: 10px; }
      .action-card h2, .action-card p { overflow-wrap: anywhere; }
    }
  `]
})
export class DashboardHomeComponent {
    authService = inject(AuthService);
}
