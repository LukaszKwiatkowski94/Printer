import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { DocumentService } from '../../services/document.service';
import { PendingUploadService } from '../../services/pending-upload.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-document-upload',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule, MatSnackBarModule, TranslatePipe],
  template: `
    <div class="upload-container">
      <mat-card class="upload-card">
        <mat-card-header>
          <mat-card-title>{{ 'upload.title' | translate }}</mat-card-title>
          <mat-card-subtitle>{{ 'upload.subtitle' | translate }}</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <div class="upload-area" (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)"
               (drop)="onDrop($event)" [class.drag-active]="isDragging">
            <mat-icon class="upload-icon">cloud_upload</mat-icon>
            <p class="upload-text">{{ 'upload.dragHere' | translate }}</p>
            <p class="upload-subtext">{{ 'upload.or' | translate }}</p>
            <button mat-raised-button color="primary" type="button" (click)="fileInput.click()">
              <mat-icon>folder_open</mat-icon> {{ 'upload.chooseFile' | translate }}
            </button>
            <input #fileInput type="file" (change)="onFileSelected($event)"
                   accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" hidden>
          </div>

          <div class="scanner-link">
            <span>{{ 'upload.scannerPrompt' | translate }}</span>
            <button mat-stroked-button type="button" (click)="goToScanner()">
              <mat-icon>document_scanner</mat-icon> {{ 'dashboard.scan' | translate }}
            </button>
          </div>

          <div *ngIf="selectedFile" class="file-info">
            <mat-icon>description</mat-icon>
            <div class="file-details">
              <p class="file-name">{{ selectedFile.name }}</p>
              <p class="file-size">{{ (selectedFile.size / 1024 / 1024).toFixed(2) }} MB</p>
            </div>
            <button mat-icon-button class="file-remove-button" type="button" [attr.aria-label]="'upload.removeFile' | translate" (click)="clearFile()">
              <mat-icon>clear</mat-icon>
            </button>
          </div>

          <div *ngIf="isUploading" class="progress" role="status">
            <mat-progress-bar mode="indeterminate"></mat-progress-bar>
            <p>{{ 'upload.progress' | translate }}</p>
          </div>

          <div *ngIf="selectedFile && !isUploading" class="upload-actions">
            <button mat-raised-button color="primary" type="button" (click)="onUpload()">
              <mat-icon>upload</mat-icon> {{ 'upload.title' | translate }}
            </button>
            <button mat-stroked-button type="button" (click)="clearFile()">{{ 'common.cancel' | translate }}</button>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .upload-container {
      width: 100%;
      max-width: 720px;
      min-width: 0;
      margin: 0 auto;
      padding: 24px 16px;
    }

    .upload-card {
      padding: 24px;
    }

    .upload-area {
      padding: 48px 24px;
      border: 2px dashed #bdbdbd;
      border-radius: 6px;
      text-align: center;
    }

    .upload-area.drag-active {
      border-color: #00897b;
      background: #e0f2f1;
    }

    .upload-icon {
      width: 54px;
      height: 54px;
      margin-bottom: 12px;
      color: #00897b;
      font-size: 54px;
    }

    .upload-text {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }

    .upload-subtext {
      margin: 12px 0;
      color: #757575;
    }

    .scanner-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 20px;
      padding-top: 18px;
      border-top: 1px solid #e0e0e0;
      color: #616161;
    }

    .scanner-link button,
    .upload-actions button {
      flex: 0 0 auto;
      min-height: 44px;
    }

    .file-info {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
      margin-top: 20px;
      padding: 14px;
      border-radius: 6px;
      background: #f5f5f5;
    }

    .file-info > mat-icon {
      flex: 0 0 auto;
      color: #00897b;
    }

    .file-remove-button {
      flex: 0 0 44px;
      width: 44px;
      min-width: 44px;
      height: 44px;
      padding: 0;
    }

    .file-details {
      flex: 1 1 auto;
      min-width: 0;
    }

    .file-name {
      margin: 0;
      overflow-wrap: anywhere;
      font-weight: 500;
    }

    .file-size {
      margin: 4px 0 0;
      color: #757575;
      font-size: 12px;
    }

    .progress {
      margin-top: 24px;
      text-align: center;
    }

    .progress p {
      margin-top: 12px;
      color: #616161;
    }

    .upload-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 20px;
    }

    @media (max-width: 600px) {
      .upload-container { padding: 12px; }
      .upload-card { padding: 16px; }
      .upload-area { padding: 32px 16px; }
    }
  `],
})
export class DocumentUploadComponent implements OnInit {
  private documentService = inject(DocumentService);
  private pendingUpload = inject(PendingUploadService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private languageService = inject(LanguageService);

  selectedFile: File | null = null;
  isUploading = false;
  isDragging = false;

  ngOnInit(): void {
    const pendingFile = this.pendingUpload.consume();
    if (pendingFile) {
      this.selectedFile = pendingFile;
      this.validateFile();
    }
  }

  goToScanner(): void {
    void this.router.navigate(['/dashboard/documents/scan']);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    const file = event.dataTransfer?.files.item(0);
    if (file) {
      this.selectedFile = file;
      this.validateFile();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    if (file) {
      this.selectedFile = file;
      this.validateFile();
      input.value = '';
    }
  }

  validateFile(): void {
    if (!this.selectedFile) return;
    const allowedFormats = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'];
    const extension = this.selectedFile.name.split('.').pop()?.toLowerCase() ?? '';

    if (this.selectedFile.size > 10 * 1024 * 1024) {
      this.snackBar.open(this.languageService.translate('upload.tooLarge'), this.languageService.translate('common.close'), { duration: 5000 });
      this.selectedFile = null;
    } else if (!allowedFormats.includes(extension)) {
      this.snackBar.open(this.languageService.translate('upload.unsupportedFormat'), this.languageService.translate('common.close'), { duration: 5000 });
      this.selectedFile = null;
    }
  }

  onUpload(): void {
    if (!this.selectedFile || this.isUploading) return;
    this.isUploading = true;
    this.documentService.uploadDocument(this.selectedFile).subscribe({
      next: () => {
        this.isUploading = false;
        this.snackBar.open(this.languageService.translate('upload.success'), this.languageService.translate('common.close'), { duration: 3000 });
        void this.router.navigate(['/dashboard/documents']);
        this.changeDetectorRef.markForCheck();
      },
      error: (error) => {
        this.isUploading = false;
        const message = error.error?.document?.[0] || this.languageService.translate('upload.error');
        this.snackBar.open(message, this.languageService.translate('common.close'), { duration: 5000 });
        this.changeDetectorRef.markForCheck();
      },
    });
  }

  clearFile(): void {
    this.selectedFile = null;
  }
}