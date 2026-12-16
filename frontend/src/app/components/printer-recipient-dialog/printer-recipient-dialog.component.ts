import { Component, Inject } from '@angular/core';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
    selector: 'app-printer-recipient-dialog',
    standalone: true,
    imports: [MatDialogModule, MatRadioModule, MatButtonModule, FormsModule, TranslatePipe],
    template: `
    <h2 mat-dialog-title>{{ 'printer.choose' | translate }}</h2>
    <mat-dialog-content>
      <mat-radio-group [(ngModel)]="selectedPrinterId" class="recipient-list">
        @for (printer of data.printers; track printer.id) {
          <mat-radio-button [value]="printer.id">{{ printer.name }} — {{ printer.email }}</mat-radio-button>
        }
      </mat-radio-group>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()">{{ 'common.cancel' | translate }}</button>
      <button mat-raised-button color="primary" [disabled]="!selectedPrinterId" (click)="dialogRef.close(selectedPrinterId)">
        {{ 'common.print' | translate }}
      </button>
    </mat-dialog-actions>
  `,
    styles: [`
    .recipient-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: min(420px, 70vw);
    }
  `]
})
export class PrinterRecipientDialogComponent {
    selectedPrinterId: number | null;

    constructor(
        public dialogRef: MatDialogRef<PrinterRecipientDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: { printers: import('../../models/auth.model').PrinterSetting[] }
    ) {
        this.selectedPrinterId = data.printers[0]?.id ?? null;
    }
}
