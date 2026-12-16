import { Component, Inject } from '@angular/core';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-printer-recipient-dialog',
    standalone: true,
    imports: [MatDialogModule, MatRadioModule, MatButtonModule, FormsModule],
    template: `
    <h2 mat-dialog-title>Wybierz drukarkę</h2>
    <mat-dialog-content>
      <mat-radio-group [(ngModel)]="selectedEmail" class="recipient-list">
        @for (email of data.emails; track email) {
          <mat-radio-button [value]="email">{{ email }}</mat-radio-button>
        }
      </mat-radio-group>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()">Anuluj</button>
      <button mat-raised-button color="primary" [disabled]="!selectedEmail" (click)="dialogRef.close(selectedEmail)">
        Wydrukuj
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
    selectedEmail: string;

    constructor(
        public dialogRef: MatDialogRef<PrinterRecipientDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: { emails: string[] }
    ) {
        this.selectedEmail = data.emails[0] ?? '';
    }
}
