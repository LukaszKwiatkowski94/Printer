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

@Component({
  selector: 'app-register',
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
    MatSnackBarModule
  ],
  template: `
    <div class="register-container">
      <mat-card class="register-card">
        <mat-card-header>
          <mat-card-title>Rejestracja</mat-card-title>
          <mat-card-subtitle>Utwórz nowe konto</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
            <mat-form-field class="full-width">
              <mat-label>Imię i nazwisko</mat-label>
              <input matInput type="text" formControlName="name" required>
              <mat-error *ngIf="registerForm.get('name')?.hasError('required')">
                Imię i nazwisko są wymagane
              </mat-error>
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" required>
              <mat-error *ngIf="registerForm.get('email')?.hasError('required')">
                Email jest wymagany
              </mat-error>
              <mat-error *ngIf="registerForm.get('email')?.hasError('email')">
                Wprowadź prawidłowy adres email
              </mat-error>
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>Hasło</mat-label>
              <input matInput type="password" formControlName="password" required>
              <mat-error *ngIf="registerForm.get('password')?.hasError('required')">
                Hasło jest wymagane
              </mat-error>
              <mat-error *ngIf="registerForm.get('password')?.hasError('minlength')">
                Hasło musi mieć co najmniej 8 znaków
              </mat-error>
            </mat-form-field>

            <mat-form-field class="full-width">
              <mat-label>Potwierdzenie hasła</mat-label>
              <input matInput type="password" formControlName="password_confirmation" required>
              <mat-error *ngIf="registerForm.get('password_confirmation')?.hasError('required')">
                Potwierdzenie hasła jest wymagane
              </mat-error>
            </mat-form-field>

            <div class="form-actions">
              <button mat-raised-button color="primary" type="submit" 
                      [disabled]="isLoading || registerForm.invalid">
                {{ isLoading ? 'Rejestracja...' : 'Zarejestruj się' }}
              </button>
            </div>

            <p class="auth-link">
              Masz już konto? <a routerLink="/login">Zaloguj się</a>
            </p>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .register-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      min-height: 100dvh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 24px 16px;
    }

    .register-card {
      width: 100%;
      max-width: 450px;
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
      .register-container {
        padding: 16px 12px;
      }

      .register-card {
        padding: 16px;
      }
    }
  `]
})
export class RegisterComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);

  isLoading = false;

  registerForm = this.fb.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', [Validators.required]]
  });

  onSubmit(): void {
    if (this.registerForm.invalid) return;

    this.isLoading = true;
    this.authService.register(this.registerForm.value as any).subscribe({
      next: (response) => {
        this.snackBar.open('Rejestracja pomyślna! Witaj ' + response.user.name, 'Zamknij', { duration: 3000 });
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isLoading = false;
        const message = error.error?.email?.[0] || 'Błąd rejestracji.';
        this.snackBar.open(message, 'Zamknij', { duration: 5000 });
      }
    });
  }
}
