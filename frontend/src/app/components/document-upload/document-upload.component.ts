import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { DocumentService } from '../../services/document.service';

@Component({
  selector: 'app-document-upload',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSnackBarModule
  ],
  template: `
    <div class="upload-container">
      <mat-card class="upload-card">
        <mat-card-header>
          <mat-card-title>Prześlij dokument</mat-card-title>
          <mat-card-subtitle>Obsługiwane formaty: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX (max 10MB)</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <div class="upload-area" 
               (dragover)="onDragOver($event)"
               (dragleave)="onDragLeave($event)"
               (drop)="onDrop($event)"
               [class.drag-active]="isDragging">
            <mat-icon class="upload-icon">cloud_upload</mat-icon>
            <p class="upload-text">Przeciągnij plik tutaj</p>
            <p class="upload-subtext">lub</p>
            <button mat-raised-button color="primary" (click)="fileInput.click()">
              Wybierz plik
            </button>
            <input #fileInput type="file" (change)="onFileSelected($event)" 
                   accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" hidden>
          </div>

          <div *ngIf="selectedFile" class="file-info">
            <mat-icon>description</mat-icon>
            <div class="file-details">
              <p class="file-name">{{ selectedFile.name }}</p>
              <p class="file-size">{{ (selectedFile.size / 1024 / 1024).toFixed(2) }} MB</p>
            </div>
            <button mat-icon-button (click)="clearFile()">
              <mat-icon>clear</mat-icon>
            </button>
          </div>

          <div *ngIf="isUploading" class="progress">
            <mat-progress-bar mode="indeterminate"></mat-progress-bar>
            <p>Przesyłanie...</p>
          </div>

          <div *ngIf="selectedFile && !isUploading" class="actions">
            <button mat-raised-button color="primary" (click)="onUpload()">
              <mat-icon>upload</mat-icon>
              Prześlij dokument
            </button>
            <button mat-stroked-button (click)="clearFile()">
              Anuluj
            </button>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .upload-container {
      padding: 24px 16px;
      max-width: 600px;
      margin: 0 auto;
      width: 100%;
      min-width: 0;
    }

    .upload-card {
      padding: 24px;
    }

    .upload-area {
      border: 2px dashed #ccc;
      border-radius: 8px;
      padding: 48px 24px;
      text-align: center;
      transition: all 0.3s ease;
      cursor: pointer;
    }

    .upload-area:hover {
      border-color: #3f51b5;
      background-color: rgba(63, 81, 181, 0.05);
    }

    .upload-area.drag-active {
      border-color: #3f51b5;
      background-color: rgba(63, 81, 181, 0.1);
    }

    .upload-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #ccc;
      margin: 0 auto 16px;
    }

    .upload-text {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
      color: #333;
    }

    .upload-subtext {
      margin: 16px 0;
      color: #999;
    }

    .file-info {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px;
      background-color: #f5f5f5;
      border-radius: 8px;
      margin-top: 24px;
    }

    .file-info mat-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      color: #3f51b5;
    }

    .file-details {
      flex: 1;
      min-width: 0;
    }

    .file-name {
      margin: 0;
      font-weight: 500;
      color: #333;
      overflow-wrap: anywhere;
    }

    .file-size {
      margin: 4px 0 0 0;
      font-size: 12px;
      color: #999;
    }

    .progress {
      margin-top: 24px;
      text-align: center;
    }

    .progress p {
      margin-top: 12px;
      color: #666;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 24px;
    }

    button {
      flex: 1;
      height: 48px;
    }

    @media (max-width: 600px) {
      .upload-container {
        padding: 12px;
      }

      .upload-card {
        padding: 16px;
      }

      .upload-area {
        padding: 32px 16px;
      }

      .file-info {
        gap: 12px;
        padding: 12px;
      }
    }
  `]
})
export class DocumentUploadComponent {
  private documentService = inject(DocumentService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);

  selectedFile: File | null = null;
  isUploading = false;
  isDragging = false;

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

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.selectedFile = files[0];
      this.validateFile();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.validateFile();
    }
  }

  validateFile(): void {
    if (!this.selectedFile) return;

    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedFormats = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'];
    const fileExtension = this.selectedFile.name.split('.').pop()?.toLowerCase() || '';

    if (this.selectedFile.size > maxSize) {
      this.snackBar.open('Plik jest zbyt duży (max 10MB)', 'Zamknij', { duration: 5000 });
      this.selectedFile = null;
      return;
    }

    if (!allowedFormats.includes(fileExtension)) {
      this.snackBar.open('Nieobsługiwany format pliku', 'Zamknij', { duration: 5000 });
      this.selectedFile = null;
      return;
    }
  }

  onUpload(): void {
    if (!this.selectedFile) return;

    this.isUploading = true;
    this.documentService.uploadDocument(this.selectedFile).subscribe({
      next: (response) => {
        this.isUploading = false;
        this.snackBar.open('Dokument przesłany pomyślnie!', 'Zamknij', { duration: 3000 });
        this.router.navigate(['/dashboard/documents']);
      },
      error: (error) => {
        this.isUploading = false;
        const message = error.error?.document?.[0] || 'Błąd przesyłania dokumentu';
        this.snackBar.open(message, 'Zamknij', { duration: 5000 });
      }
    });
  }

  clearFile(): void {
    this.selectedFile = null;
  }
}
