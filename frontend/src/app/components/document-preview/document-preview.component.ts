import { ChangeDetectorRef, Component, DestroyRef, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DocumentService } from '../../services/document.service';
import { Document, DocumentLog } from '../../models/document.model';
import { PrinterRecipientDialogComponent } from '../printer-recipient-dialog/printer-recipient-dialog.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-document-preview',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatListModule,
    MatSnackBarModule,
    MatChipsModule,
    MatDialogModule,
    TranslatePipe
  ],
  template: `
    <div class="preview-container">
      <div class="back-button">
        <button mat-button routerLink="/dashboard/documents">
          <mat-icon>arrow_back</mat-icon>
          {{ 'document.preview.back' | translate }}
        </button>
      </div>

      <div *ngIf="isLoading" class="loading">
        <mat-spinner diameter="50"></mat-spinner>
      </div>

      <div *ngIf="!isLoading && document" class="content">
        <mat-card class="document-info">
          <mat-card-header>
            <mat-card-title>{{ document.filename }}</mat-card-title>
          </mat-card-header>

          <mat-card-content>
            <div class="info-grid">
              <div class="info-item">
                <span class="label">{{ 'document.status' | translate }}:</span>
                <mat-chip [ngClass]="'status-' + document.status">
                  {{ getStatusLabel(document.status) }}
                </mat-chip>
              </div>
              <div class="info-item">
                <span class="label">{{ 'document.preview.uploadedAt' | translate }}</span>
                <span>{{ document.created_at | date: 'medium' }}</span>
              </div>
              <div class="info-item">
                <span class="label">{{ 'document.preview.updatedAt' | translate }}</span>
                <span>{{ document.updated_at | date: 'medium' }}</span>
              </div>
            </div>

            <div class="actions">
              <button mat-raised-button color="primary" (click)="onDownload()">
                <mat-icon>download</mat-icon>
                {{ 'document.download' | translate }}
              </button>
                    <button mat-raised-button color="accent" (click)="onPrint()">
                <mat-icon>print</mat-icon>
                {{ 'common.print' | translate }}
              </button>
              <button mat-stroked-button color="warn" (click)="onDelete()">
                <mat-icon>delete</mat-icon>
                {{ 'printer.delete' | translate }}
              </button>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card class="file-preview-card">
          <mat-card-header>
            <mat-card-title>{{ 'document.previewDocument' | translate }}</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <div *ngIf="isFileLoading" class="file-preview-loading" role="status">
              <mat-spinner diameter="36"></mat-spinner>
              <span>{{ 'document.preview.loading' | translate }}</span>
            </div>
            <div *ngIf="filePreviewError" class="file-preview-error" role="alert">
              <mat-icon>error_outline</mat-icon>
              <span>{{ filePreviewError }}</span>
            </div>
            <iframe *ngIf="!isFileLoading && !filePreviewError && previewKind === 'pdf' && safePreviewUrl"
                    class="pdf-viewer" [src]="safePreviewUrl" [title]="('document.preview.pdfAlt' | translate) + ': ' + document.filename">
            </iframe>
            <img *ngIf="!isFileLoading && !filePreviewError && previewKind === 'image' && filePreviewUrl"
                 class="image-viewer" [src]="filePreviewUrl" [alt]="('document.preview.imageAlt' | translate) + ': ' + document.filename">
            <div *ngIf="previewKind === 'unsupported'" class="preview-unavailable">
              <mat-icon>description</mat-icon>
              <span>{{ 'document.preview.unsupported' | translate }}</span>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card class="logs-card">
          <mat-card-header>
            <mat-card-title>{{ 'document.preview.history' | translate }}</mat-card-title>
          </mat-card-header>

          <mat-card-content *ngIf="logs.length > 0; else noLogs">
            <mat-list>
              <mat-list-item *ngFor="let log of logs">
                <mat-icon matListItemIcon [ngClass]="'log-' + log.status">
                  {{ getLogIcon(log.status) }}
                </mat-icon>
                <div matListItemTitle>
                  {{ getLogStatus(log.status) }}
                </div>
                <div matListItemLine>
                  {{ log.created_at | date: 'medium' }}
                </div>
                <div *ngIf="log.error_message" matListItemLine class="error-message">
                  {{ log.error_message }}
                </div>
              </mat-list-item>
            </mat-list>
          </mat-card-content>

          <ng-template #noLogs>
            <p class="no-logs">{{ 'document.preview.noHistory' | translate }}</p>
          </ng-template>
        </mat-card>
      </div>

      <div *ngIf="!isLoading && !document" class="not-found">
        <mat-icon>error</mat-icon>
        <p>{{ documentError || ('document.preview.notFound' | translate) }}</p>
      </div>
    </div>
  `,
  styles: [`
    .preview-container {
      padding: 24px 16px;
      max-width: 800px;
      margin: 0 auto;
      width: 100%;
      min-width: 0;
    }

    .back-button {
      margin-bottom: 24px;
    }

    .content {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .document-info {
      padding: 24px;
      min-width: 0;
    }

    .document-info mat-card-title {
      overflow-wrap: anywhere;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 24px;
      margin-bottom: 24px;
    }

    .info-item {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .label {
      font-weight: 500;
      color: #666;
      font-size: 12px;
      text-transform: uppercase;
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

    .actions {
      display: flex;
      gap: 12px;
      margin-top: 24px;
      flex-wrap: wrap;
    }

    .actions button {
      flex: 1 1 130px;
      min-width: 0;
      height: 48px;
      white-space: normal;
    }

    .logs-card {
      padding: 24px;
      min-width: 0;
    }

    .file-preview-card {
      padding: 24px;
      min-width: 0;
    }

    .pdf-viewer {
      display: block;
      width: 100%;
      height: min(78vh, 960px);
      min-height: 480px;
      border: 1px solid #e0e0e0;
      background: #f5f5f5;
    }

    .image-viewer {
      display: block;
      width: 100%;
      max-height: 78vh;
      object-fit: contain;
      background: #f5f5f5;
    }

    .file-preview-loading,
    .file-preview-error,
    .preview-unavailable {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-height: 180px;
      color: #616161;
      text-align: center;
    }

    .file-preview-error {
      color: #b3261e;
    }

    .preview-unavailable mat-icon {
      flex: 0 0 auto;
      color: #00897b;
    }

    mat-list {
      padding: 0;
    }

    .log-sent mat-icon {
      color: #388e3c;
    }

    .log-failed mat-icon {
      color: #c62828;
    }

    .log-pending mat-icon {
      color: #f57c00;
    }

    .error-message {
      color: #c62828;
      font-size: 12px !important;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .no-logs {
      text-align: center;
      color: #999;
      padding: 24px;
    }

    .loading {
      display: flex;
      justify-content: center;
      padding: 48px;
    }

    .not-found {
      text-align: center;
      padding: 48px 24px;
      color: #999;
    }

    .not-found mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #ccc;
      margin: 0 auto 16px;
    }

    @media (max-width: 600px) {
      .preview-container {
        padding: 12px;
      }

      .document-info,
      .file-preview-card,
      .logs-card {
        padding: 16px;
      }

      .pdf-viewer {
        height: 68vh;
        min-height: 360px;
      }

      .info-grid {
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
      }

      .actions {
        flex-direction: column;
      }

      .actions button {
        width: 100%;
      }
    }
  `]
})
export class DocumentPreviewComponent implements OnInit, OnDestroy {
  private documentService = inject(DocumentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private sanitizer = inject(DomSanitizer);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);
  private dialog = inject(MatDialog);
  private languageService = inject(LanguageService);

  document: Document | null = null;
  logs: DocumentLog[] = [];
  isLoading = true;
  documentError: string | null = null;
  isFileLoading = false;
  filePreviewError: string | null = null;
  previewKind: 'pdf' | 'image' | 'unsupported' | null = null;
  filePreviewUrl: string | null = null;
  safePreviewUrl: SafeResourceUrl | null = null;
  private documentRequestId = 0;
  private fileRequestId = 0;

  ngOnInit(): void {
    this.route.paramMap.pipe(
      map((params) => params.get('id')),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((id) => {
      const documentId = Number(id);
      if (!id || !Number.isSafeInteger(documentId) || documentId <= 0) {
        this.document = null;
        this.logs = [];
        this.isLoading = false;
        this.documentError = null;
        this.clearPreviewState();
        this.changeDetectorRef.markForCheck();
        return;
      }
      this.loadDocument(documentId);
    });
  }

  ngOnDestroy(): void {
    this.releasePreviewUrl();
  }

  loadDocument(id: number): void {
    const requestId = ++this.documentRequestId;
    this.isLoading = true;
    this.document = null;
    this.logs = [];
    this.documentError = null;
    this.clearPreviewState();
    this.changeDetectorRef.markForCheck();
    this.documentService.getDocument(id).subscribe({
      next: (response) => {
        if (requestId !== this.documentRequestId) return;
        this.document = response.document;
        this.logs = response.document.logs ?? [];
        this.isLoading = false;
        this.changeDetectorRef.markForCheck();
        this.loadFilePreview(response.document);
      },
      error: () => {
        if (requestId !== this.documentRequestId) return;
        this.documentError = this.languageService.translate('document.preview.loadError');
        this.isLoading = false;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  private loadFilePreview(document: Document): void {
    const requestId = ++this.fileRequestId;
    const extension = document.filename.split('.').pop()?.toLowerCase() ?? '';
    const imageTypes: Record<string, string> = {
      jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    };
    const imageMime = imageTypes[extension];
    this.previewKind = extension === 'pdf' ? 'pdf' : imageMime ? 'image' : 'unsupported';
    if (this.previewKind === 'unsupported') return;

    this.isFileLoading = true;
    this.filePreviewError = null;
    this.changeDetectorRef.markForCheck();
    this.documentService.getDocumentFile(document.id).subscribe({
      next: (blob) => {
        if (requestId !== this.fileRequestId) return;
        const mimeType = this.previewKind === 'pdf' ? 'application/pdf' : imageMime;
        const previewBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
        this.filePreviewUrl = URL.createObjectURL(previewBlob);
        this.safePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.filePreviewUrl);
        this.isFileLoading = false;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        if (requestId !== this.fileRequestId) return;
        this.isFileLoading = false;
        this.filePreviewError = this.languageService.translate('document.preview.fileError');
        this.changeDetectorRef.markForCheck();
      },
    });
  }

  private clearPreviewState(): void {
    this.fileRequestId++;
    this.releasePreviewUrl();
    this.isFileLoading = false;
    this.filePreviewError = null;
    this.previewKind = null;
    this.safePreviewUrl = null;
  }

  private releasePreviewUrl(): void {
    if (this.filePreviewUrl) URL.revokeObjectURL(this.filePreviewUrl);
    this.filePreviewUrl = null;
    this.safePreviewUrl = null;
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

  getLogStatus(status: string): string {
    const statuses: { [key: string]: string } = {
      'sent': this.languageService.translate('document.log.sent'),
      'failed': this.languageService.translate('document.log.failed'),
      'pending': this.languageService.translate('document.log.pending')
    };
    return statuses[status] || status;
  }

  getLogIcon(status: string): string {
    const icons: { [key: string]: string } = {
      'sent': 'check_circle',
      'failed': 'error',
      'pending': 'schedule'
    };
    return icons[status] || 'info';
  }

  onDownload(): void {
    if (this.document) {
      this.documentService.downloadDocument(this.document.id, this.document.filename);
    }
  }

  onPrint(): void {
    if (this.document) {
      const alreadySent = this.document.status === 'printing' || this.document.status === 'completed' ||
        this.logs.some((log) => log.status === 'sent');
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
            this.sendToPrinter(settings.printer_settings[0].id);
            return;
          }

          const dialogRef = this.dialog.open(PrinterRecipientDialogComponent, {
            data: { printers: settings.printer_settings },
            width: '480px'
          });

          dialogRef.afterClosed().subscribe((printerSettingId: number | undefined) => {
            if (printerSettingId) {
              this.sendToPrinter(printerSettingId);
            }
          });
        },
        error: () => {
          this.snackBar.open(this.languageService.translate('document.printerLoadError'), this.languageService.translate('common.close'), { duration: 5000 });
        }
      });
    }
  }

  private sendToPrinter(printerSettingId: number): void {
    if (!this.document) return;

    this.documentService.sendToPrinter(this.document.id, printerSettingId).subscribe({
      next: () => {
        this.snackBar.open(this.languageService.translate('document.sent'), this.languageService.translate('common.close'), { duration: 3000 });
        if (this.document) {
          this.loadDocument(this.document.id);
        }
        this.changeDetectorRef.markForCheck();
      },
      error: (error) => {
        const message = error.error?.error || this.languageService.translate('document.sendError');
        this.snackBar.open(message, this.languageService.translate('common.close'), { duration: 5000 });
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  onDelete(): void {
    if (!this.document) return;
    if (confirm(this.languageService.translate('document.deleteConfirm'))) {
      this.documentService.deleteDocument(this.document.id).subscribe({
        next: () => {
          this.snackBar.open(this.languageService.translate('document.deleted'), this.languageService.translate('common.close'), { duration: 3000 });
          void this.router.navigate(['/dashboard/documents']);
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
