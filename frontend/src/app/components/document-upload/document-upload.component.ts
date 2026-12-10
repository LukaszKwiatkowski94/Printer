import { ChangeDetectorRef, Component, inject, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { DocumentService } from '../../services/document.service';
import { DocumentScannerService, PdfPage, ScanCorner, ScanResult } from '../../services/document-scanner.service';

interface ScanPage {
  id: number;
  file: File;
  sourceUrl: string;
  result: ScanResult | null;
  previewUrl: string | null;
  draftCorners: ScanCorner[];
  isProcessing: boolean;
  isEditingCrop: boolean;
}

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
          <mat-card-subtitle>PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX lub skan zdjęć do PDF (max 10 MB)</mat-card-subtitle>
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

          <section class="scanner" aria-labelledby="scanner-title">
            <div class="scanner-heading">
              <div>
                <h2 id="scanner-title">Skanuj zdjęcia do PDF</h2>
                <p>Dodaj zdjęcia stron z komputera lub telefonu. Możesz też zrobić zdjęcie aparatem.</p>
              </div>
              <mat-icon aria-hidden="true">document_scanner</mat-icon>
            </div>

            <div class="scanner-actions">
              <button mat-stroked-button type="button" (click)="imageInput.click()" [disabled]="isUploading || isCreatingPdf">
                <mat-icon>add_photo_alternate</mat-icon>
                Wybierz zdjęcia
              </button>
              <button mat-stroked-button type="button" (click)="cameraInput.click()" [disabled]="isUploading || isCreatingPdf">
                <mat-icon>photo_camera</mat-icon>
                Zrób zdjęcie
              </button>
              <input #imageInput type="file" accept="image/jpeg,image/png,image/webp" multiple
                     (change)="onScanFilesSelected($event)" hidden>
              <input #cameraInput type="file" accept="image/*" capture="environment" multiple
                     (change)="onScanFilesSelected($event)" hidden>
            </div>

            <label class="auto-correction">
              <input type="checkbox" [checked]="autoCorrectEdges" (change)="onAutoCorrectionChange($event)"
                     [disabled]="scanPages.length === 0 || isUploading || isCreatingPdf">
              <span>Automatycznie dopasuj krawędzie</span>
            </label>

            <div class="scan-dropzone" (dragover)="onScanDragOver($event)" (dragleave)="onScanDragLeave($event)"
                 (drop)="onScanDrop($event)" [class.drag-active]="isScanDragging">
              Upuść tutaj pliki JPG, PNG lub WebP
            </div>

            <p *ngIf="isProcessingImages()" class="scanner-status" role="status">Przetwarzanie zdjęć…</p>

            <div *ngIf="scanPages.length > 0" class="scan-pages">
              <article *ngFor="let page of scanPages; let index = index" class="scan-page">
                <header class="scan-page-header">
                  <strong>Strona {{ index + 1 }}</strong>
                  <span>{{ page.file.name }}</span>
                  <button mat-icon-button type="button" [attr.aria-label]="'Usuń stronę ' + (index + 1)"
                          (click)="removeScanPage(page.id)" [disabled]="isUploading || isCreatingPdf">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </header>

                <div *ngIf="page.isProcessing" class="page-processing" role="status">Przetwarzanie strony…</div>

                <ng-container *ngIf="page.result && !page.isEditingCrop">
                  <img class="page-preview" [src]="page.previewUrl ?? ''" [alt]="'Podgląd strony ' + (index + 1)">
                  <p class="correction-note" *ngIf="autoCorrectEdges && !page.result.corrected">
                    Nie wykryto krawędzi. Użyto całego zdjęcia.
                  </p>
                  <div class="page-tools">
                    <button mat-button type="button" (click)="rotatePage(page)" [disabled]="page.isProcessing || isUploading || isCreatingPdf">
                      <mat-icon>rotate_right</mat-icon> Obróć
                    </button>
                    <button mat-button type="button" (click)="beginCropEdit(page)" [disabled]="isUploading || isCreatingPdf">
                      <mat-icon>crop</mat-icon> Dopasuj kadr
                    </button>
                    <button mat-button type="button" (click)="movePage(index, -1)" [disabled]="index === 0 || isUploading || isCreatingPdf"
                            aria-label="Przenieś stronę wcześniej">
                      <mat-icon>arrow_upward</mat-icon>
                    </button>
                    <button mat-button type="button" (click)="movePage(index, 1)"
                            [disabled]="index === scanPages.length - 1 || isUploading || isCreatingPdf"
                            aria-label="Przenieś stronę później">
                      <mat-icon>arrow_downward</mat-icon>
                    </button>
                  </div>
                </ng-container>

                <div *ngIf="page.isEditingCrop && page.result" class="crop-editor">
                  <div class="crop-stage">
                    <img [src]="page.sourceUrl" [alt]="'Oryginalne zdjęcie strony ' + (index + 1)">
                    <svg #cropSvg class="crop-overlay"
                         [attr.viewBox]="'0 0 ' + page.result.sourceWidth + ' ' + page.result.sourceHeight"
                         preserveAspectRatio="none" (pointermove)="moveCropCorner($event, page)"
                         (pointerup)="endCropCornerDrag($event)" (pointercancel)="endCropCornerDrag($event)">
                      <polygon [attr.points]="cornerPoints(page.draftCorners)"></polygon>
                      <circle *ngFor="let corner of page.draftCorners; let cornerIndex = index"
                              [attr.cx]="corner.x" [attr.cy]="corner.y" [attr.r]="cropHandleRadius(page)"
                              (pointerdown)="startCropCornerDrag($event, page, cornerIndex)"></circle>
                    </svg>
                  </div>
                  <p>Przeciągnij uchwyty do narożników dokumentu.</p>
                  <div class="page-tools">
                    <button mat-button type="button" (click)="saveCrop(page)" [disabled]="page.isProcessing">
                      <mat-icon>check</mat-icon> Zastosuj kadr
                    </button>
                    <button mat-button type="button" (click)="cancelCrop(page)">Anuluj</button>
                  </div>
                </div>
              </article>
            </div>

            <div *ngIf="scanPages.length > 0" class="scan-footer">
              <button mat-raised-button color="primary" type="button" (click)="createScannedPdf()"
                      [disabled]="isProcessingImages() || scanPages.some(page => page.isProcessing || !page.result) || isCreatingPdf || isUploading">
                <mat-icon>picture_as_pdf</mat-icon>
                {{ isCreatingPdf ? 'Tworzenie PDF…' : 'Utwórz PDF' }}
              </button>
              <button mat-button type="button" (click)="clearScan()" [disabled]="isUploading || isCreatingPdf">
                Wyczyść skan
              </button>
            </div>
          </section>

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

      .scanner {
        border-top: 1px solid #e0e0e0;
        margin-top: 28px;
        padding-top: 24px;
      }

      .scanner-heading {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }

      .scanner-heading h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
      }

      .scanner-heading p {
        margin: 8px 0 0;
        color: #666;
        line-height: 1.45;
      }

      .scanner-heading > mat-icon {
        color: #00897b;
      }

      .scanner-actions,
      .page-tools,
      .scan-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .scanner-actions {
        margin-top: 16px;
      }

      .scanner-actions button,
      .page-tools button,
      .scan-footer button {
        flex: 0 1 auto;
        min-height: 40px;
      }

      .auto-correction {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-top: 16px;
        cursor: pointer;
      }

      .auto-correction input {
        width: 18px;
        height: 18px;
        accent-color: #00897b;
      }

      .scan-dropzone {
        margin-top: 16px;
        padding: 16px;
        border: 1px dashed #9e9e9e;
        border-radius: 6px;
        color: #616161;
        text-align: center;
      }

      .scan-dropzone.drag-active {
        border-color: #00897b;
        background: #e0f2f1;
      }

      .scanner-status,
      .correction-note {
        color: #8a5700;
        font-size: 13px;
      }

      .scan-pages {
        display: grid;
        gap: 12px;
        margin-top: 16px;
      }

      .scan-page {
        min-width: 0;
        border: 1px solid #e0e0e0;
        border-radius: 6px;
        padding: 12px;
      }

      .scan-page-header {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .scan-page-header span {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
        color: #666;
        font-size: 13px;
      }

      .page-preview {
        display: block;
        max-width: 100%;
        max-height: 420px;
        object-fit: contain;
        margin: 8px auto;
      }

      .correction-note {
        margin: 8px 0;
      }

      .page-tools {
        justify-content: flex-start;
        margin-top: 8px;
      }

      .page-processing {
        padding: 28px 12px;
        color: #666;
        text-align: center;
      }

      .crop-editor > p {
        margin: 8px 0;
        color: #666;
        font-size: 13px;
      }

      .crop-stage {
        position: relative;
        width: min(100%, 560px);
        margin: 12px auto 0;
      }

      .crop-stage img {
        display: block;
        width: 100%;
        height: auto;
      }

      .crop-overlay {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        touch-action: none;
      }

      .crop-overlay polygon {
        fill: rgba(0, 137, 123, 0.12);
        stroke: #00a693;
        stroke-width: 8;
        vector-effect: non-scaling-stroke;
      }

      .crop-overlay circle {
        fill: #fff;
        stroke: #00796b;
        stroke-width: 5;
        vector-effect: non-scaling-stroke;
        cursor: grab;
        pointer-events: all;
      }

      .crop-overlay circle:active {
        cursor: grabbing;
      }

      .scan-footer {
        margin-top: 16px;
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

      .scanner-actions button {
        min-height: 44px;
      }
    }
  `]
})
export class DocumentUploadComponent implements OnDestroy {
  private documentService = inject(DocumentService);
  private scannerService = inject(DocumentScannerService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private changeDetectorRef = inject(ChangeDetectorRef);

  selectedFile: File | null = null;
  isUploading = false;
  isDragging = false;
  isScanDragging = false;
  isCreatingPdf = false;
  isProcessingImages = signal(false);
  autoCorrectEdges = true;
  scanPages: ScanPage[] = [];
  private nextPageId = 0;
  private draggingCorner: { pageId: number; cornerIndex: number } | null = null;

  ngOnDestroy(): void {
    this.scanPages.forEach((page) => {
      URL.revokeObjectURL(page.sourceUrl);
      if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
    });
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

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      if (Array.from(files).every((file) => file.type.startsWith('image/'))) {
        void this.addScanFiles(files);
        return;
      }
      this.clearScan();
      this.selectedFile = files[0];
      this.validateFile();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.clearScan();
      this.selectedFile = input.files[0];
      this.validateFile();
    }
  }

  onScanFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      void this.addScanFiles(input.files);
      input.value = '';
    }
  }

  onScanDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isScanDragging = true;
  }

  onScanDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isScanDragging = false;
  }

  onScanDrop(event: DragEvent): void {
    event.preventDefault();
    this.isScanDragging = false;
    const files = event.dataTransfer?.files;
    if (files?.length) void this.addScanFiles(files);
  }

  async addScanFiles(files: FileList | File[]): Promise<void> {
    const images = Array.from(files).filter((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
    if (images.length !== files.length) {
      this.snackBar.open('Wybierz zdjęcia JPG, PNG lub WebP.', 'Zamknij', { duration: 5000 });
    }
    if (images.length === 0) return;

    if (this.selectedFile && !this.isUploading) this.selectedFile = null;
    const newPages = images.map((file): ScanPage => ({
      id: this.nextPageId++,
      file,
      sourceUrl: URL.createObjectURL(file),
      result: null,
      previewUrl: null,
      draftCorners: [],
      isProcessing: true,
      isEditingCrop: false,
    }));
    this.scanPages = [...this.scanPages, ...newPages];
    this.isProcessingImages.set(true);

    for (const page of newPages) await this.processPage(page);
    this.isProcessingImages.set(this.scanPages.some((page) => page.isProcessing));
  }

  async onAutoCorrectionChange(event: Event): Promise<void> {
    this.autoCorrectEdges = (event.target as HTMLInputElement).checked;
    if (!this.scanPages.length) return;

    this.invalidateScannedPdf();
    this.isProcessingImages.set(true);
    for (const page of this.scanPages) {
      page.isProcessing = true;
      page.isEditingCrop = false;
      await this.processPage(page);
    }
    this.isProcessingImages.set(false);
  }

  beginCropEdit(page: ScanPage): void {
    if (!page.result) return;
    page.draftCorners = page.result.corners.map((corner) => ({ ...corner }));
    page.isEditingCrop = true;
  }

  startCropCornerDrag(event: PointerEvent, page: ScanPage, cornerIndex: number): void {
    event.preventDefault();
    (event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
    this.draggingCorner = { pageId: page.id, cornerIndex };
  }

  moveCropCorner(event: PointerEvent, page: ScanPage): void {
    if (!this.draggingCorner || this.draggingCorner.pageId !== page.id || !page.result) return;
    const svg = event.currentTarget as SVGSVGElement;
    const bounds = svg.getBoundingClientRect();
    const x = Math.max(0, Math.min(page.result.sourceWidth,
      ((event.clientX - bounds.left) / bounds.width) * page.result.sourceWidth));
    const y = Math.max(0, Math.min(page.result.sourceHeight,
      ((event.clientY - bounds.top) / bounds.height) * page.result.sourceHeight));
    page.draftCorners = page.draftCorners.map((corner, index) =>
      index === this.draggingCorner?.cornerIndex ? { x, y } : corner
    );
  }

  endCropCornerDrag(event: PointerEvent): void {
    const svg = event.currentTarget as SVGSVGElement;
    if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
    this.draggingCorner = null;
  }

  cornerPoints(corners: ScanCorner[]): string {
    return corners.map((corner) => `${corner.x},${corner.y}`).join(' ');
  }

  cropHandleRadius(page: ScanPage): number {
    if (!page.result) return 32;
    return Math.max(24, Math.max(page.result.sourceWidth, page.result.sourceHeight) * 0.04);
  }

  async saveCrop(page: ScanPage): Promise<void> {
    if (page.draftCorners.length !== 4) return;
    page.isProcessing = true;
    try {
      this.setPageResult(page, await this.scannerService.cropImage(page.file, page.draftCorners));
      this.invalidateScannedPdf();
      page.isEditingCrop = false;
    } catch (error) {
      this.showError(error);
    } finally {
      page.isProcessing = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  cancelCrop(page: ScanPage): void {
    page.isEditingCrop = false;
    this.draggingCorner = null;
  }

  async rotatePage(page: ScanPage): Promise<void> {
    if (!page.result) return;
    page.isProcessing = true;
    try {
      const image = new Image();
      const url = URL.createObjectURL(page.result.image);
      try {
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalHeight;
        canvas.height = image.naturalWidth;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Nie można obrócić obrazu.');
        context.translate(canvas.width, 0);
        context.rotate(Math.PI / 2);
        context.drawImage(image, 0, 0);
        const imageBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Nie można obrócić obrazu.')), 'image/jpeg', 0.9);
        });
        this.setPageResult(page, {
          ...page.result,
          image: imageBlob,
          width: canvas.width,
          height: canvas.height,
          corrected: false,
        });
        this.invalidateScannedPdf();
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      this.showError(error);
    } finally {
      page.isProcessing = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  movePage(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (target < 0 || target >= this.scanPages.length) return;
    const pages = [...this.scanPages];
    [pages[index], pages[target]] = [pages[target], pages[index]];
    this.scanPages = pages;
    this.invalidateScannedPdf();
  }

  removeScanPage(id: number): void {
    const page = this.scanPages.find((item) => item.id === id);
    if (page) {
      URL.revokeObjectURL(page.sourceUrl);
      if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
    }
    this.scanPages = this.scanPages.filter((item) => item.id !== id);
    this.selectedFile = null;
  }

  clearScan(): void {
    this.scanPages.forEach((page) => {
      URL.revokeObjectURL(page.sourceUrl);
      if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
    });
    this.scanPages = [];
    this.selectedFile = null;
    this.isProcessingImages.set(false);
    this.draggingCorner = null;
  }

  async createScannedPdf(): Promise<void> {
    const pages: PdfPage[] = this.scanPages
      .filter((page): page is ScanPage & { result: ScanResult } => page.result !== null)
      .map((page) => ({ image: page.result.image, width: page.result.width, height: page.result.height }));
    if (pages.length !== this.scanPages.length || pages.length === 0) return;

    this.selectedFile = null;
    this.isCreatingPdf = true;
    try {
      const pdf = await this.scannerService.createPdf(pages, `skan-${Date.now()}.pdf`);
      this.selectedFile = pdf;
      this.snackBar.open(`PDF gotowy (${(pdf.size / 1024 / 1024).toFixed(2)} MB). Sprawdź podgląd i wybierz „Prześlij dokument”.`, 'Zamknij', { duration: 6000 });
    } catch (error) {
      this.showError(error);
    } finally {
      this.isCreatingPdf = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  private async processPage(page: ScanPage): Promise<void> {
    if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
    page.previewUrl = null;
    page.result = null;
    try {
      const result = await this.scannerService.processImage(page.file, this.autoCorrectEdges);
      this.setPageResult(page, result);
      if (this.autoCorrectEdges && !result.corrected) {
        this.snackBar.open('Nie wykryto pewnych krawędzi; użyto całego zdjęcia.', 'Zamknij', { duration: 3500 });
      }
    } catch (error) {
      this.showError(error);
    } finally {
      page.isProcessing = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  private showError(error: unknown): void {
    const message = error instanceof Error ? error.message : 'Nie udało się przetworzyć zdjęcia.';
    this.snackBar.open(message, 'Zamknij', { duration: 6000 });
  }

  private setPageResult(page: ScanPage, result: ScanResult): void {
    if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
    page.result = result;
    page.previewUrl = URL.createObjectURL(result.image);
  }

  private invalidateScannedPdf(): void {
    if (this.scanPages.length > 0 && this.selectedFile?.type === 'application/pdf') {
      this.selectedFile = null;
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
