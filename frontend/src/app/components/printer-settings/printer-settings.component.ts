import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-printer-settings',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule,
        MatSlideToggleModule,
        MatButtonModule,
        MatSnackBarModule
    ],
    template: `
    <div class="settings-container">
      <h2>Ustawienia drukarki</h2>
      <mat-card>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="save()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Adresy e-mail drukarek</mat-label>
              <textarea matInput formControlName="printerEmails" rows="6"
                placeholder="drukarka1@example.com&#10;drukarka2@example.com"></textarea>
              <mat-hint>Każdy istniejący adres e-mail wpisz w nowej linii</mat-hint>
            </mat-form-field>

            <mat-slide-toggle formControlName="includeEmailBody">
              Dołącz treść maila
            </mat-slide-toggle>

            <div class="actions">
              <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || isSaving">
                Zapisz ustawienia
              </button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `,
    styles: [`
    .settings-container { max-width: 720px; margin: 24px auto; padding: 0 16px; }
    h2 { margin-bottom: 16px; }
    mat-card { padding: 8px; }
    form { display: flex; flex-direction: column; gap: 20px; }
    .full-width { width: 100%; }
    .actions { display: flex; justify-content: flex-end; }
  `]
})
export class PrinterSettingsComponent implements OnInit {
    private authService = inject(AuthService);
    private snackBar = inject(MatSnackBar);
    private formBuilder = inject(FormBuilder);
    private changeDetectorRef = inject(ChangeDetectorRef);

    isSaving = false;
    form = this.formBuilder.nonNullable.group({
        printerEmails: [''],
        includeEmailBody: [true]
    });

    ngOnInit(): void {
        this.authService.getPrinterSettings().subscribe({
            next: (settings) => {
                this.form.patchValue({
                    printerEmails: settings.printer_emails.join('\n'),
                    includeEmailBody: settings.include_email_body
                });
                this.changeDetectorRef.markForCheck();
            }
        });
    }

    save(): void {
        if (this.form.invalid) return;

        const emails = this.form.controls.printerEmails.value
            .split(/\r?\n|,/)
            .map((email) => email.trim())
            .filter(Boolean);

        const invalidEmail = emails.find((email) => {
            const domain = email.split('@')[1]?.toLowerCase();
            return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                || ['example.com', 'example.net', 'example.org', 'invalid'].includes(domain);
        });
        if (invalidEmail) {
            this.snackBar.open(`Nieprawidłowy adres lub domena testowa: ${invalidEmail}`, 'Zamknij', { duration: 5000 });
            return;
        }

        this.isSaving = true;
        this.changeDetectorRef.markForCheck();
        this.authService.updatePrinterSettings({
            printer_emails: [...new Set(emails.map((email) => email.toLowerCase()))],
            include_email_body: this.form.controls.includeEmailBody.value
        }).subscribe({
            next: () => {
                this.isSaving = false;
                this.changeDetectorRef.markForCheck();
                this.snackBar.open('Ustawienia drukarki zapisano', 'Zamknij', { duration: 3000 });
            },
            error: (error) => {
                this.isSaving = false;
                this.changeDetectorRef.markForCheck();
                this.snackBar.open(error.error?.message || 'Nie udało się zapisać ustawień', 'Zamknij', { duration: 5000 });
            }
        });
    }
}
