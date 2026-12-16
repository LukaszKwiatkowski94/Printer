import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';
import { PrinterSetting } from '../../models/auth.model';
import { LanguageService } from '../../services/language.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
    selector: 'app-printer-settings',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule,
        MatSlideToggleModule,
        MatButtonModule,
        MatIconModule,
        MatSnackBarModule,
        TranslatePipe
    ],
    template: `
    <div class="settings-container">
      <header class="settings-header">
        <h2>{{ 'printer.settingsTitle' | translate }}</h2>
        <button mat-raised-button color="primary" type="button" (click)="addPrinter()">
          <mat-icon>add</mat-icon>
          {{ 'printer.add' | translate }}
        </button>
      </header>

      @if (printerSettings.length === 0) {
        <mat-card class="empty-state">
          <mat-card-content>
            <mat-icon>print_disabled</mat-icon>
            <h3>{{ 'printer.emptyTitle' | translate }}</h3>
            <p>{{ 'printer.emptyDescription' | translate }}</p>
          </mat-card-content>
        </mat-card>
      }

      @for (printer of printerSettings; track printer.id ? 'id-' + printer.id : 'new-' + $index) {
        <mat-card class="printer-card">
          <mat-card-header>
            <mat-card-title>{{ printer.name || ('printer.newName' | translate) }}</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <div class="printer-fields">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'printer.name' | translate }}</mat-label>
                <input matInput [(ngModel)]="printer.name" [ngModelOptions]="{standalone: true}" (ngModelChange)="markDirty()">
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'printer.email' | translate }}</mat-label>
                <input matInput type="email" [(ngModel)]="printer.email" [ngModelOptions]="{standalone: true}" (ngModelChange)="markDirty()">
              </mat-form-field>

              <mat-slide-toggle [(ngModel)]="printer.include_email_body" [ngModelOptions]="{standalone: true}" (ngModelChange)="markDirty()">
                {{ 'printer.includeBody' | translate }}
              </mat-slide-toggle>
            </div>

            <div class="printer-actions">
              <button mat-button color="warn" type="button" (click)="removePrinter(printer)">
                <mat-icon>delete</mat-icon>
                {{ 'printer.delete' | translate }}
              </button>
              <button mat-raised-button color="primary" type="button" [disabled]="!isPrinterValid(printer)" (click)="savePrinter(printer)">
                {{ 'printer.save' | translate }}
              </button>
            </div>
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
    styles: [`
    .settings-container { max-width: 720px; margin: 24px auto; padding: 0 16px; }
    .settings-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .settings-header h2 { margin: 0; }
    .printer-card { margin-bottom: 16px; }
    mat-card-header { padding: 16px 16px 8px; }
    mat-card-content { padding: 8px 16px 16px; }
    .printer-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; align-items: center; }
    mat-slide-toggle { grid-column: 1 / -1; }
    .printer-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
    .empty-state { text-align: center; }
    .empty-state mat-icon { width: 48px; height: 48px; font-size: 48px; color: #90a4ae; }
    @media (max-width: 600px) {
      .settings-header { align-items: stretch; flex-direction: column; }
      .printer-fields { grid-template-columns: 1fr; }
      mat-slide-toggle { grid-column: auto; }
      .printer-actions { justify-content: space-between; }
    }
  `]
})
export class PrinterSettingsComponent implements OnInit {
    private authService = inject(AuthService);
    private snackBar = inject(MatSnackBar);
    private changeDetectorRef = inject(ChangeDetectorRef);
    private languageService = inject(LanguageService);
    private destroyRef = inject(DestroyRef);

    printerSettings: PrinterSetting[] = [];

    ngOnInit(): void {
        this.languageService.language$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.changeDetectorRef.markForCheck());
        this.loadPrinters();
    }

    loadPrinters(): void {
        this.authService.getPrinterSettings().subscribe({
            next: (settings) => {
                this.printerSettings = settings.printer_settings;
                this.changeDetectorRef.markForCheck();
            },
            error: () => this.snackBar.open(this.languageService.translate('printer.loadError'), this.languageService.translate('common.close'), { duration: 5000 })
        });
    }

    addPrinter(): void {
        this.printerSettings = [...this.printerSettings, {
            id: 0,
            user_id: 0,
            name: '',
            email: '',
            include_email_body: true,
            created_at: '',
            updated_at: ''
        }];
        this.changeDetectorRef.markForCheck();
    }

    isPrinterValid(printer: PrinterSetting): boolean {
        const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(printer.email);
        const reservedDomain = ['example.com', 'example.net', 'example.org', 'invalid'].includes(printer.email.split('@')[1]?.toLowerCase());
        const duplicate = this.printerSettings.filter((item) => item.email.toLowerCase() === printer.email.toLowerCase()).length > 1;
        return printer.name.trim().length > 0 && emailValid && !reservedDomain && !duplicate;
    }

    markDirty(): void {
        this.changeDetectorRef.markForCheck();
    }

    savePrinter(printer: PrinterSetting): void {
        if (!this.isPrinterValid(printer)) return;

        const payload = {
            name: printer.name.trim(),
            email: printer.email.trim().toLowerCase(),
            include_email_body: printer.include_email_body
        };

        const request = printer.id
            ? this.authService.updatePrinterSetting(printer.id, payload)
            : this.authService.createPrinterSetting(payload);

        request.subscribe({
            next: (response) => {
                const saved = response.printer_setting;
                this.printerSettings = this.printerSettings.map((item) => item === printer ? saved : item);
                this.changeDetectorRef.markForCheck();
                this.snackBar.open(response.message, this.languageService.translate('common.close'), { duration: 3000 });
            },
            error: (error) => {
                this.snackBar.open(error.error?.message || error.error?.email?.[0] || this.languageService.translate('printer.saveError'), this.languageService.translate('common.close'), { duration: 5000 });
            }
        });
    }

    removePrinter(printer: PrinterSetting): void {
        if (!confirm(this.languageService.translate('printer.deleteConfirm', { name: printer.name || printer.email }))) return;

        if (!printer.id) {
            this.printerSettings = this.printerSettings.filter((item) => item !== printer);
            this.changeDetectorRef.markForCheck();
            return;
        }

        this.authService.deletePrinterSetting(printer.id).subscribe({
            next: (response) => {
                this.printerSettings = this.printerSettings.filter((item) => item.id !== printer.id);
                this.changeDetectorRef.markForCheck();
                this.snackBar.open(response.message, this.languageService.translate('common.close'), { duration: 3000 });
            },
            error: () => this.snackBar.open(this.languageService.translate('printer.deleteError'), this.languageService.translate('common.close'), { duration: 5000 })
        });
    }
}
