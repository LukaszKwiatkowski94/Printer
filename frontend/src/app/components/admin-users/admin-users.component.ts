import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { finalize, timeout } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/auth.model';

@Component({
    selector: 'app-admin-users',
    standalone: true,
    imports: [
        CommonModule,
        MatButtonModule,
        MatCardModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatSnackBarModule
    ],
    template: `
    <h1>Użytkownicy</h1>

    @if (isLoading) {
      <mat-spinner diameter="40"></mat-spinner>
    } @else if (loadError) {
      <mat-card class="load-state">
        <mat-card-content>
          <p>{{ loadError }}</p>
          <button mat-raised-button color="primary" type="button" (click)="loadUsers()">
            <mat-icon>refresh</mat-icon>
            Spróbuj ponownie
          </button>
        </mat-card-content>
      </mat-card>
    } @else if (users.length === 0) {
      <mat-card class="load-state">
        <mat-card-content>
          <p>Brak użytkowników do wyświetlenia.</p>
        </mat-card-content>
      </mat-card>
    } @else {
      @for (user of users; track user.id) {
        <mat-card class="user-card">
          <mat-card-header>
            <mat-card-title>{{ user.name }}</mat-card-title>
            <mat-card-subtitle>{{ user.email }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-actions align="end">
            <span class="status" [class.active]="user.is_active">
              {{ user.is_active ? 'Aktywny' : 'Oczekuje na aktywację' }}
            </span>
            @if (user.is_admin) {
              <span class="admin-label">Administrator</span>
            }
            <button
              mat-raised-button
              [color]="user.is_active ? 'warn' : 'primary'"
              [disabled]="isUpdating === user.id"
              (click)="setActive(user)">
              <mat-icon>{{ user.is_active ? 'block' : 'check_circle' }}</mat-icon>
              {{ user.is_active ? 'Dezaktywuj' : 'Aktywuj' }}
            </button>
          </mat-card-actions>
        </mat-card>
      }
    }
  `,
    styles: [`
    :host { display: block; max-width: 900px; }
    h1 { margin-bottom: 20px; font-size: 24px; }
    .user-card { margin-bottom: 12px; }
    mat-card-actions { gap: 12px; align-items: center; }
    .status { margin-right: auto; color: #a33; }
    .status.active { color: #287a4d; }
    .admin-label { color: #555; font-weight: 600; }
    .load-state { max-width: 480px; }
  `]
})
export class AdminUsersComponent implements OnInit {
    private authService = inject(AuthService);
    private snackBar = inject(MatSnackBar);
    private changeDetectorRef = inject(ChangeDetectorRef);

    users: User[] = [];
    isLoading = true;
    isUpdating: number | null = null;
    loadError = '';

    ngOnInit(): void {
        this.loadUsers();
    }

    loadUsers(): void {
        this.isLoading = true;
        this.loadError = '';
        this.changeDetectorRef.markForCheck();

        this.authService.getAdminUsers().pipe(
            timeout(15000),
            finalize(() => {
                this.isLoading = false;
                this.changeDetectorRef.markForCheck();
            })
        ).subscribe({
            next: (response) => {
                this.users = response.users;
                this.changeDetectorRef.markForCheck();
            },
            error: (error) => {
                this.users = [];
                this.loadError = error.name === 'TimeoutError'
                    ? 'Przekroczono czas oczekiwania na listę użytkowników.'
                    : error.error?.message || 'Nie udało się pobrać listy użytkowników.';
                this.changeDetectorRef.markForCheck();
            }
        });
    }

    setActive(user: User): void {
        this.isUpdating = user.id;
        this.changeDetectorRef.markForCheck();
        this.authService.setUserActive(user.id, !user.is_active).pipe(
            timeout(15000),
            finalize(() => {
                this.isUpdating = null;
                this.changeDetectorRef.markForCheck();
            })
        ).subscribe({
            next: (response) => {
                user.is_active = response.user.is_active;
                user.activated_at = response.user.activated_at;
                this.changeDetectorRef.markForCheck();
                this.snackBar.open(response.message, 'OK', { duration: 3000 });
            },
            error: (error) => {
                this.snackBar.open(
                    error.name === 'TimeoutError'
                        ? 'Przekroczono czas oczekiwania na zmianę statusu konta.'
                        : error.error?.message || 'Nie udało się zmienić statusu konta.',
                    'OK',
                    { duration: 5000 }
                );
                this.changeDetectorRef.markForCheck();
            }
        });
    }
}
