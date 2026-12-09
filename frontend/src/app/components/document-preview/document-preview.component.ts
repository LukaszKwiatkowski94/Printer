import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { DocumentService } from '../../services/document.service';
import { Document, DocumentLog } from '../../models/document.model';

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
    MatChipsModule
  ],
  template: `
    <div class="preview-container">
      <div class="back-button">
        <button mat-button routerLink="/dashboard/documents">
          <mat-icon>arrow_back</mat-icon>
          Wróć do listy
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
                <span class="label">Status:</span>
                <mat-chip [ngClass]="'status-' + document.status">
                  {{ getStatusLabel(document.status) }}
                </mat-chip>
              </div>
              <div class="info-item">
                <span class="label">Data przesłania:</span>
                <span>{{ document.created_at | date: 'medium' }}</span>
              </div>
              <div class="info-item">
                <span class="label">Ostatnia aktualizacja:</span>
                <span>{{ document.updated_at | date: 'medium' }}</span>
              </div>
            </div>

            <div class="actions">
              <button mat-raised-button color="primary" (click)="onDownload()">
                <mat-icon>download</mat-icon>
                Pobierz
              </button>
              <button mat-raised-button color="accent" (click)="onPrint()"
                      [disabled]="document.status === 'completed'">
                <mat-icon>print</mat-icon>
                Wydrukuj
              </button>
              <button mat-stroked-button color="warn" (click)="onDelete()">
                <mat-icon>delete</mat-icon>
                Usuń
              </button>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card class="logs-card">
          <mat-card-header>
            <mat-card-title>Historia wysyłek</mat-card-title>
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
            <p class="no-logs">Brak historii wysyłek</p>
          </ng-template>
        </mat-card>
      </div>

      <div *ngIf="!isLoading && !document" class="not-found">
        <mat-icon>error</mat-icon>
        <p>Dokument nie znaleziony</p>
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
      .logs-card {
        padding: 16px;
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
export class DocumentPreviewComponent implements OnInit {
  private documentService = inject(DocumentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  document: Document | null = null;
  logs: DocumentLog[] = [];
  isLoading = true;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadDocument(Number(id));
    }
  }

  loadDocument(id: number): void {
    this.isLoading = true;
    this.documentService.getDocument(id).subscribe({
      next: (response) => {
        this.document = response.document;
        this.loadLogs(id);
      },
      error: () => {
        this.snackBar.open('Błąd ładowania dokumentu', 'Zamknij', { duration: 5000 });
        this.isLoading = false;
      }
    });
  }

  loadLogs(id: number): void {
    this.documentService.getDocumentLogs(id).subscribe({
      next: (response) => {
        this.logs = response.logs;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  getStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      'uploaded': 'Przesłany',
      'printing': 'Drukowanie',
      'completed': 'Wydrukowany',
      'failed': 'Błąd',
      'deleted': 'Usunięty'
    };
    return labels[status] || status;
  }

  getLogStatus(status: string): string {
    const statuses: { [key: string]: string } = {
      'sent': 'Wysłany pomyślnie',
      'failed': 'Błąd wysyłania',
      'pending': 'Oczekuje'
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
      this.documentService.sendToPrinter(this.document.id).subscribe({
        next: () => {
          this.snackBar.open('Dokument wysłany do drukarki!', 'Zamknij', { duration: 3000 });
          if (this.document) {
            this.loadDocument(this.document.id);
          }
        },
        error: (error) => {
          const message = error.error?.error || 'Błąd wysyłania dokumentu';
          this.snackBar.open(message, 'Zamknij', { duration: 5000 });
        }
      });
    }
  }

  onDelete(): void {
    if (!this.document) return;
    if (confirm('Czy na pewno chcesz usunąć ten dokument?')) {
      this.documentService.deleteDocument(this.document.id).subscribe({
        next: () => {
          this.snackBar.open('Dokument usunięty', 'Zamknij', { duration: 3000 });
          this.router.navigate(['/dashboard/documents']);
        },
        error: () => {
          this.snackBar.open('Błąd usuwania dokumentu', 'Zamknij', { duration: 5000 });
        }
      });
    }
  }
}
