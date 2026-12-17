import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageSwitcherComponent } from '../language-switcher/language-switcher.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    TranslatePipe,
    LanguageSwitcherComponent
  ],
  template: `
    <div class="login-container">
      <div class="language-position"><app-language-switcher></app-language-switcher></div>
      <mat-card class="login-card">
        <mat-card-header>
          <mat-card-title>{{ 'auth.loginTitle' | translate }}</mat-card-title>
          <mat-card-subtitle>{{ 'app.subtitle' | translate }}</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            <mat-form-field class="full-width">
              <mat-label>{{ 'auth.email' | translate }}</mat-label>
              <input matInput type="email" formControlName="email" required>
              <mat-error *ngIf="loginForm.get('email')?.hasError('required')">
                {{ 'auth.requiredEmail' | translate }}
              </mat-error>
              <mat-error *ngIf="loginForm.get('email')?.hasError('email')">
                {{ 'auth.invalidEmail' | translate }}
              </mat-error>
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>{{ 'auth.password' | translate }}</mat-label>
              <input matInput type="password" formControlName="password" required>
              <mat-error *ngIf="loginForm.get('password')?.hasError('required')">
                {{ 'auth.requiredPassword' | translate }}
              </mat-error>
            </mat-form-field>

            <div class="form-actions">
              <button mat-raised-button color="primary" type="submit" 
                      [disabled]="isLoading || loginForm.invalid">
                {{ isLoading ? ('auth.loginLoading' | translate) : ('auth.login' | translate) }}
              </button>
            </div>

            <p class="auth-link">
              {{ 'auth.noAccount' | translate }} <a routerLink="/register">{{ 'auth.register' | translate }}</a>
            </p>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .login-container {
      position: relative;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      min-height: 100dvh;
      padding: 24px 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .language-position { position: absolute; top: 16px; right: 16px; z-index: 1; }

    .login-card {
      width: 100%;
      max-width: 400px;
      padding: 24px;
    }

    mat-form-field {
      margin-bottom: 16px;
    }

    .full-width {
      width: 100%;
    }

    .form-actions {
      margin: 24px 0 16px 0;
    }

    button {
      width: 100%;
      height: 48px;
    }

    .auth-link {
      text-align: center;
      margin-top: 16px;
      color: #666;
    }

    .auth-link a {
      color: #667eea;
      text-decoration: none;
      font-weight: 500;
    }

    .auth-link a:hover {
      text-decoration: underline;
    }

    @media (max-width: 480px) {
      .login-container {
        padding: 16px 12px;
      }

      .login-card {
        padding: 16px;
      }
    }
  `]
})
export class LoginComponent {
  private languageService = inject(LanguageService);

  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);

  isLoading = false;

  constructor() {
    console.log('✅ LoginComponent initialized');
  }

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  onSubmit(): void {
    if (this.loginForm.invalid) return;

    this.isLoading = true;
    this.authService.login(this.loginForm.value as any).subscribe({
      next: (response) => {
        this.snackBar.open(this.languageService.translate('auth.loginSuccess'), this.languageService.translate('common.close'), { duration: 3000 });
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isLoading = false;
        const message = error.error?.code === 'account_pending_activation'
          ? 'Twoje konto oczekuje na aktywację przez administratora. Nie możesz jeszcze korzystać z aplikacji.'
          : (error.error?.email?.[0] || this.languageService.translate('auth.loginError'));
        this.snackBar.open(message, this.languageService.translate('common.close'), { duration: 8000 });
      }
    });
  }
}
