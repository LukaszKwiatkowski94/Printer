import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink, Router } from '@angular/router';
import { DocumentService } from '../../services/document.service';
import { Document } from '../../models/document.model';
import { PrinterRecipientDialogComponent } from '../printer-recipient-dialog/printer-recipient-dialog.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-document-list',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatChipsModule,
    MatPaginatorModule,
    MatTooltipModule,
    MatDialogModule,
    RouterLink,
    TranslatePipe
  ],
  template: `
    <div class="document-list-container">
      <div class="list-header">
        <h2>{{ 'document.title' | translate }}</h2>
        <button mat-raised-button color="primary" routerLink="/dashboard/documents/upload">
          <mat-icon>upload</mat-icon>
          {{ 'document.uploadNew' | translate }}
        </button>
      </div>

      <div *ngIf="isLoading" class="loading">
        <mat-spinner diameter="50"></mat-spinner>
      </div>

      <div class="table-scroll" *ngIf="!isLoading && documents.length > 0">
      <table mat-table [dataSource]="documents" class="documents-table">
        <ng-container matColumnDef="filename">
          <th mat-header-cell *matHeaderCellDef>{{ 'document.file' | translate }}</th>
          <td mat-cell *matCellDef="let element">
            {{ element.filename }}
          </td>
        </ng-container>

        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>{{ 'document.status' | translate }}</th>
          <td mat-cell *matCellDef="let element">
            <mat-chip [ngClass]="'status-' + element.status">
              {{ getStatusLabel(element.status) }}
            </mat-chip>
          </td>
        </ng-container>

        <ng-container matColumnDef="created_at">
          <th mat-header-cell *matHeaderCellDef>{{ 'document.date' | translate }}</th>
          <td mat-cell *matCellDef="let element">
            {{ element.created_at | date: 'medium' }}
          </td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>{{ 'document.actions' | translate }}</th>
          <td mat-cell *matCellDef="let element">
            <button mat-icon-button [matTooltip]="'document.previewDocument' | translate" [attr.aria-label]="'document.previewDocument' | translate" (click)="onPreview(element)">
              <mat-icon>visibility</mat-icon>
            </button>
            <button mat-icon-button [matTooltip]="'document.downloadDocument' | translate" [attr.aria-label]="'document.downloadDocument' | translate" (click)="onDownload(element)">
              <mat-icon>download</mat-icon>
            </button>
                <button mat-icon-button [matTooltip]="'document.printDocument' | translate" color="primary"
                  [attr.aria-label]="'document.printDocument' | translate" (click)="onPrint(element)">
              <mat-icon>print</mat-icon>
            </button>
            <button mat-icon-button [matTooltip]="'document.deleteDocument' | translate" color="warn" [attr.aria-label]="'document.deleteDocument' | translate" (click)="onDelete(element)">
              <mat-icon>delete</mat-icon>
            </button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;" class="table-row"></tr>
      </table>
        </div>

      <div class="mobile-document-list" *ngIf="!isLoading && documents.length > 0">
        <article class="mobile-document" *ngFor="let document of documents">
          <div class="mobile-document-heading">
            <mat-icon aria-hidden="true">description</mat-icon>
            <strong>{{ document.filename }}</strong>
          </div>
          <div class="mobile-document-meta">
            <mat-chip [ngClass]="'status-' + document.status">{{ getStatusLabel(document.status) }}</mat-chip>
            <time>{{ document.created_at | date: 'mediumDate' }}</time>
          </div>
          <div class="mobile-actions" role="group" [attr.aria-label]="'document.actionsFor' | translate:{name: document.filename}">
            <button mat-icon-button [matTooltip]="'document.previewDocument' | translate" [attr.aria-label]="'document.previewDocument' | translate" (click)="onPreview(document)">
              <mat-icon>visibility</mat-icon>
            </button>
            <button mat-icon-button [matTooltip]="'document.downloadDocument' | translate" [attr.aria-label]="'document.downloadDocument' | translate" (click)="onDownload(document)">
              <mat-icon>download</mat-icon>
            </button>
                <button mat-icon-button [matTooltip]="'document.printDocument' | translate" [attr.aria-label]="'document.printDocument' | translate" color="primary"
                  (click)="onPrint(document)">
              <mat-icon>print</mat-icon>
            </button>
            <button mat-icon-button [matTooltip]="'document.deleteDocument' | translate" [attr.aria-label]="'document.deleteDocument' | translate" color="warn" (click)="onDelete(document)">
              <mat-icon>delete</mat-icon>
            </button>
          </div>
        </article>
      </div>

      <div *ngIf="!isLoading && documents.length === 0" class="empty-state">
        <mat-icon>description</mat-icon>
        <p>{{ 'document.empty' | translate }}</p>
        <button mat-raised-button color="primary" routerLink="/dashboard/documents/upload">
          {{ 'dashboard.upload' | translate }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .document-list-container {
      padding: 24px;
      min-width: 0;
    }

    .list-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      flex-wrap: wrap;
      gap: 16px;
    }

    .list-header h2 {
      margin: 0;
      flex: 1;
    }

    .documents-table {
      width: 100%;
      min-width: 640px;
      margin-top: 16px;
    }

    .table-scroll {
      width: 100%;
      overflow-x: auto;
      overscroll-behavior-x: contain;
    }

    .mobile-document-list {
      display: none;
    }

    .documents-table .mat-column-filename {
      overflow-wrap: anywhere;
    }

    .documents-table .mat-column-actions {
      white-space: nowrap;
    }

    .table-row:hover {
      background-color: rgba(0, 0, 0, 0.04);
    }

    .status-uploaded {
      background-color: #e3f2fd;
      color: #1976d2;
    }

    .status-completed {
      background-color: #e8f5e9;
      color: #388e3c;
    }

    .status-failed {
      background-color: #ffebee;
      color: #c62828;
    }

    mat-chip {
      font-size: 12px;
    }

    .loading {
      display: flex;
      justify-content: center;
      padding: 48px;
    }

    .empty-state {
      text-align: center;
      padding: 48px 24px;
      color: #999;
    }

    .empty-state mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #ccc;
      margin: 0 auto 16px;
    }

    .empty-state p {
      margin: 0 0 24px 0;
      font-size: 16px;
    }

    button[matTooltip] {
      margin: 0 4px;
    }

    @media (max-width: 700px) {
      .document-list-container {
        padding: 16px 12px;
      }

      .list-header {
        align-items: stretch;
      }

      .list-header h2 {
        flex-basis: 100%;
      }

      .list-header button {
        align-self: flex-start;
        min-height: 44px;
        white-space: normal;
      }

      .table-scroll {
        display: none;
      }

      .mobile-document-list {
        display: grid;
        gap: 12px;
      }

      .mobile-document {
        display: grid;
        gap: 12px;
        min-width: 0;
        padding: 14px;
        border: 1px solid #e0e0e0;
        border-radius: 6px;
      }

      .mobile-document-heading {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        min-width: 0;
      }

      .mobile-document-heading mat-icon {
        flex: 0 0 24px;
        color: #00897b;
      }

      .mobile-document-heading strong {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .mobile-document-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        color: #616161;
        font-size: 13px;
      }

      .mobile-actions {
        display: flex;
        justify-content: space-between;
        gap: 4px;
        padding-top: 6px;
        border-top: 1px solid #eeeeee;
      }

      .mobile-actions button {
        flex: 0 0 44px;
        width: 44px;
        height: 44px;
      }
    }
  `]
})
export class DocumentListComponent implements OnInit {
  private documentService = inject(DocumentService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private dialog = inject(MatDialog);
  private languageService = inject(LanguageService);

  documents: Document[] = [];
  isLoading = true;
  displayedColumns = ['filename', 'status', 'created_at', 'actions'];

  ngOnInit(): void {
    this.loadDocuments();
  }

  loadDocuments(): void {
    this.isLoading = true;
    this.changeDetectorRef.markForCheck();
    this.documentService.getDocuments().subscribe({
      next: (response) => {
        this.documents = response.documents;
        this.isLoading = false;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.snackBar.open(this.languageService.translate('document.loadError'), this.languageService.translate('common.close'), { duration: 5000 });
        this.isLoading = false;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  getStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      'uploaded': this.languageService.translate('document.status.uploaded'),
      'printing': this.languageService.translate('document.status.printing'),
      'completed': this.languageService.translate('document.status.completed'),
      'failed': this.languageService.translate('document.status.failed'),
      'deleted': this.languageService.translate('document.status.deleted')
    };
    return labels[status] || status;
  }

  onPreview(document: Document): void {
    this.router.navigate(['/dashboard/documents', document.id]);
  }

  onDownload(document: Document): void {
    this.documentService.downloadDocument(document.id, document.filename);
  }

  onPrint(document: Document): void {
    const alreadySent = document.status === 'printing' || document.status === 'completed' ||
      document.logs?.some((log) => log.status === 'sent');
    if (alreadySent && !confirm(this.languageService.translate('document.printConfirm'))) {
      return;
    }

    this.documentService.getPrinterSettings().subscribe({
      next: (settings) => {
        if (settings.printer_settings.length === 0) {
          this.snackBar.open(this.languageService.translate('document.configurePrinter'), this.languageService.translate('common.close'), { duration: 5000 });
          return;
        }

        if (settings.printer_settings.length === 1) {
          this.sendToPrinter(document, settings.printer_settings[0].id);
          return;
        }

        const dialogRef = this.dialog.open(PrinterRecipientDialogComponent, {
          data: { printers: settings.printer_settings },
          width: '480px'
        });

        dialogRef.afterClosed().subscribe((printerSettingId: number | undefined) => {
          if (printerSettingId) {
            this.sendToPrinter(document, printerSettingId);
          }
        });
      },
      error: () => {
        this.snackBar.open(this.languageService.translate('document.printerLoadError'), this.languageService.translate('common.close'), { duration: 5000 });
      }
    });
  }

  private sendToPrinter(document: Document, printerSettingId: number): void {
    this.documentService.sendToPrinter(document.id, printerSettingId).subscribe({
      next: () => {
        this.snackBar.open(this.languageService.translate('document.sent'), this.languageService.translate('common.close'), { duration: 3000 });
        this.loadDocuments();
        this.changeDetectorRef.markForCheck();
      },
      error: (error) => {
        const message = error.error?.error || this.languageService.translate('document.sendError');
        this.snackBar.open(message, this.languageService.translate('common.close'), { duration: 5000 });
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  onDelete(document: Document): void {
    if (confirm(this.languageService.translate('document.deleteConfirm'))) {
      this.documentService.deleteDocument(document.id).subscribe({
        next: () => {
          this.snackBar.open(this.languageService.translate('document.deleted'), this.languageService.translate('common.close'), { duration: 3000 });
          this.loadDocuments();
          this.changeDetectorRef.markForCheck();
        },
        error: () => {
          this.snackBar.open(this.languageService.translate('document.deleteError'), this.languageService.translate('common.close'), { duration: 5000 });
          this.changeDetectorRef.markForCheck();
        }
      });
    }
  }
}
