import { ChangeDetectorRef, Component, inject, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { DocumentScannerService, PdfPage, ScanCorner, ScanResult } from '../../services/document-scanner.service';
import { PendingUploadService } from '../../services/pending-upload.service';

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
    selector: 'app-document-scan',
    standalone: true,
    imports: [CommonModule, MatButtonModule, MatIconModule, MatProgressBarModule, MatSnackBarModule],
    template: `
    <main class="scan-shell">
      <header class="scan-heading">
        <div>
          <h1>Skanuj dokument</h1>
          <p>Dodaj zdjęcia stron, dopasuj krawędzie i utwórz wielostronicowy PDF.</p>
        </div>
        <button mat-stroked-button type="button" (click)="goToUpload()">
          <mat-icon>upload_file</mat-icon>
          Prześlij plik
        </button>
      </header>

      <section class="capture-tools" aria-label="Dodaj strony do skanu">
        <button mat-raised-button color="primary" type="button" (click)="imageInput.click()"
                [disabled]="isCreatingPdf">
          <mat-icon>add_photo_alternate</mat-icon>
          Wybierz zdjęcia
        </button>
        <button mat-stroked-button type="button" (click)="cameraInput.click()" [disabled]="isCreatingPdf">
          <mat-icon>photo_camera</mat-icon>
          Zrób zdjęcie
        </button>
        <input #imageInput type="file" accept="image/jpeg,image/png,image/webp" multiple
               (change)="onFilesSelected($event)" hidden>
        <input #cameraInput type="file" accept="image/*" capture="environment" multiple
               (change)="onFilesSelected($event)" hidden>
        <label class="auto-correction">
          <input type="checkbox" [checked]="autoCorrectEdges" (change)="onAutoCorrectionChange($event)"
                 [disabled]="scanPages.length === 0 || isProcessingImages() || isCreatingPdf">
          <span>Automatycznie dopasuj krawędzie</span>
        </label>
      </section>

      <div class="scan-dropzone" (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)"
           (drop)="onDrop($event)" [class.drag-active]="isDragging">
        <mat-icon aria-hidden="true">photo_library</mat-icon>
        <span>Przeciągnij zdjęcia tutaj lub wybierz pliki</span>
        <small>JPG, PNG lub WebP</small>
      </div>

      <div *ngIf="isProcessingImages()" class="processing" role="status">
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        <span>Przetwarzanie stron…</span>
      </div>

      <section *ngIf="scanPages.length > 0" class="pages" aria-label="Strony skanu">
        <article *ngFor="let page of scanPages; let index = index" class="page"
           [class.crop-active]="page.isEditingCrop">
          <header class="page-header">
            <strong>Strona {{ index + 1 }}</strong>
            <span class="page-filename">{{ page.file.name }}</span>
            <button mat-icon-button class="page-delete" type="button"
                    [attr.aria-label]="'Usuń stronę ' + (index + 1)"
                    (click)="removePage(page.id)" [disabled]="page.isProcessing || isCreatingPdf">
              <mat-icon>delete_outline</mat-icon>
            </button>
          </header>

          <div *ngIf="page.isProcessing" class="page-processing" role="status">Przetwarzanie strony…</div>
          <p *ngIf="!page.isProcessing && !page.result" class="page-error">
            Nie udało się przetworzyć zdjęcia. Usuń stronę i dodaj je ponownie.
          </p>

          <ng-container *ngIf="page.result && !page.isEditingCrop">
            <img class="page-preview" [src]="page.previewUrl ?? ''" [alt]="'Podgląd strony ' + (index + 1)">
            <p class="correction-note" *ngIf="autoCorrectEdges && !page.result.corrected">
              Nie wykryto krawędzi. Użyto całego zdjęcia.
            </p>
            <div class="page-tools">
              <button mat-button type="button" (click)="rotatePage(page)"
                      [disabled]="page.isProcessing || isCreatingPdf">
                <mat-icon>rotate_right</mat-icon> Obróć
              </button>
              <button mat-button type="button" (click)="beginCropEdit(page)"
                      [disabled]="page.isProcessing || isCreatingPdf">
                <mat-icon>crop</mat-icon> Dopasuj kadr
              </button>
              <button mat-icon-button type="button" aria-label="Przenieś stronę wcześniej"
                      (click)="movePage(index, -1)" [disabled]="index === 0 || page.isProcessing || isCreatingPdf">
                <mat-icon>arrow_upward</mat-icon>
              </button>
              <button mat-icon-button type="button" aria-label="Przenieś stronę później"
                      (click)="movePage(index, 1)"
                      [disabled]="index === scanPages.length - 1 || page.isProcessing || isCreatingPdf">
                <mat-icon>arrow_downward</mat-icon>
              </button>
            </div>
          </ng-container>

          <div *ngIf="page.isEditingCrop && page.result" class="crop-editor">
            <div class="crop-stage" [ngStyle]="cropStageStyle(page)">
              <img [src]="page.sourceUrl" [alt]="'Oryginalne zdjęcie strony ' + (index + 1)">
              <svg class="crop-overlay"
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
      </section>

      <section *ngIf="generatedPdf" class="generated-pdf" aria-live="polite">
        <mat-icon>picture_as_pdf</mat-icon>
        <div>
          <strong>{{ generatedPdf.name }}</strong>
          <span>{{ (generatedPdf.size / 1024 / 1024).toFixed(2) }} MB</span>
        </div>
        <button mat-raised-button color="primary" type="button" (click)="continueToUpload()">
          Przejdź do wysyłania
          <mat-icon>arrow_forward</mat-icon>
        </button>
      </section>

      <footer *ngIf="scanPages.length > 0" class="scan-footer">
        <button mat-raised-button color="primary" type="button" (click)="createScannedPdf()"
                [disabled]="isProcessingImages() || scanPages.some(page => page.isProcessing || !page.result) || isCreatingPdf">
          <mat-icon>picture_as_pdf</mat-icon>
          {{ isCreatingPdf ? 'Tworzenie PDF…' : 'Utwórz PDF' }}
        </button>
        <button mat-button type="button" (click)="clearScan()" [disabled]="isCreatingPdf">Wyczyść skan</button>
      </footer>
    </main>
  `,
    styles: [`
    :host {
      display: block;
      width: 100%;
      min-width: 0;
    }

    .scan-shell {
      width: 100%;
      max-width: 1400px;
      min-width: 0;
      margin: 0 auto;
      padding: 28px clamp(16px, 3vw, 40px) 48px;
    }

    .scan-heading {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 24px;
    }

    .scan-heading h1 {
      margin: 0;
      font-size: 26px;
    }

    .scan-heading p {
      margin: 8px 0 0;
      color: #616161;
      line-height: 1.5;
    }

    .capture-tools,
    .page-tools,
    .scan-footer {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .capture-tools button,
    .page-tools button,
    .scan-footer button,
    .generated-pdf button,
    .scan-heading button {
      flex: 0 0 auto;
      min-height: 44px;
    }

    .auto-correction {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      min-height: 44px;
      margin-left: 12px;
      cursor: pointer;
    }

    .auto-correction input {
      width: 18px;
      height: 18px;
      accent-color: #00897b;
    }

    .scan-dropzone {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      margin-top: 20px;
      padding: 32px 16px;
      border: 1px dashed #9e9e9e;
      border-radius: 6px;
      color: #616161;
      text-align: center;
    }

    .scan-dropzone mat-icon {
      color: #00897b;
    }

    .scan-dropzone small,
    .generated-pdf span {
      color: #757575;
    }

    .scan-dropzone.drag-active {
      border-color: #00897b;
      background: #e0f2f1;
    }

    .processing,
    .page-processing {
      color: #616161;
      text-align: center;
    }

    .processing {
      display: grid;
      gap: 8px;
      margin-top: 20px;
    }

    .pages {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 390px), 1fr));
      align-items: start;
      gap: 16px;
      margin-top: 22px;
    }

    .page {
      min-width: 0;
      padding: 16px;
      border: 1px solid #e0e0e0;
      border-radius: 6px;
    }

    .page.crop-active {
      grid-column: 1 / -1;
    }

    .page-header {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
    }

    .page-filename {
      flex: 1 1 auto;
      min-width: 0;
      overflow-wrap: anywhere;
      color: #616161;
      font-size: 13px;
    }

    .page-delete {
      flex: 0 0 44px;
      width: 44px;
      height: 44px;
      min-width: 44px;
      padding: 0;
    }

    .page-preview {
      display: block;
      width: auto;
      max-width: 100%;
      max-height: 620px;
      object-fit: contain;
      margin: 12px auto;
    }

    .page-tools {
      margin-top: 8px;
    }

    .page-processing {
      padding: 44px 12px;
    }

    .page-error,
    .correction-note {
      color: #8a5700;
      font-size: 13px;
    }

    .crop-editor > p {
      margin: 8px 0;
      color: #616161;
      font-size: 13px;
    }

    .crop-stage {
      position: relative;
      max-width: 100%;
      margin: 14px auto 0;
    }

    .crop-stage img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: fill;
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

    .generated-pdf {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-top: 24px;
      padding: 16px;
      border-block: 1px solid #dedede;
    }

    .generated-pdf > mat-icon {
      color: #00897b;
    }

    .generated-pdf div {
      display: grid;
      gap: 4px;
      flex: 1 1 auto;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .scan-footer {
      margin-top: 18px;
    }

    @media (max-width: 700px) {
      .scan-shell {
        padding: 18px 12px 32px;
      }

      .scan-heading {
        flex-direction: column;
        gap: 12px;
      }

      .scan-heading h1 {
        font-size: 22px;
      }

      .capture-tools {
        align-items: stretch;
      }

      .capture-tools button {
        flex: 1 1 150px;
      }

      .auto-correction {
        margin-left: 0;
      }

      .pages {
        grid-template-columns: minmax(0, 1fr);
      }

      .page {
        padding: 12px;
      }

      .page-preview {
        max-height: 55vh;
      }

      .generated-pdf {
        flex-wrap: wrap;
      }

      .generated-pdf button {
        flex: 1 1 100%;
      }
    }
  `],
})
export class DocumentScanComponent implements OnDestroy {
    private scannerService = inject(DocumentScannerService);
    private pendingUpload = inject(PendingUploadService);
    private router = inject(Router);
    private snackBar = inject(MatSnackBar);
    private changeDetectorRef = inject(ChangeDetectorRef);

    scanPages: ScanPage[] = [];
    generatedPdf: File | null = null;
    isProcessingImages = signal(false);
    isCreatingPdf = false;
    isDragging = false;
    autoCorrectEdges = true;
    private nextPageId = 0;
    private draggingCorner: { pageId: number; cornerIndex: number } | null = null;

    ngOnDestroy(): void {
        this.releasePageUrls();
    }

    goToUpload(): void {
        this.router.navigate(['/dashboard/documents/upload']);
    }

    onFilesSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        if (input.files?.length) {
            void this.addFiles(input.files);
            input.value = '';
        }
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
        if (files?.length) void this.addFiles(files);
    }

    async addFiles(files: FileList | File[]): Promise<void> {
        const images = Array.from(files).filter((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
        if (images.length !== files.length) {
            this.snackBar.open('Wybierz zdjęcia JPG, PNG lub WebP.', 'Zamknij', { duration: 5000 });
        }
        if (images.length === 0) return;

        this.invalidatePdf();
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
        this.changeDetectorRef.markForCheck();
    }

    async onAutoCorrectionChange(event: Event): Promise<void> {
        this.autoCorrectEdges = (event.target as HTMLInputElement).checked;
        if (!this.scanPages.length) return;

        this.invalidatePdf();
        this.isProcessingImages.set(true);
        for (const page of this.scanPages) {
            page.isProcessing = true;
            page.isEditingCrop = false;
            await this.processPage(page);
        }
        this.isProcessingImages.set(false);
        this.changeDetectorRef.markForCheck();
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
        return page.result ? Math.max(24, Math.max(page.result.sourceWidth, page.result.sourceHeight) * 0.04) : 32;
    }

    cropStageStyle(page: ScanPage): { width: string; height: string } {
        if (!page.result) return { width: '100%', height: 'auto' };
        const horizontalInset = window.innerWidth <= 700 ? 48 : 96;
        const availableWidth = Math.max(1, Math.min(1280, window.innerWidth - horizontalInset));
        const availableHeight = Math.max(1, window.innerHeight * 0.72);
        const scale = Math.min(
            availableWidth / page.result.sourceWidth,
            availableHeight / page.result.sourceHeight
        );
        return {
            width: `${Math.max(1, Math.round(page.result.sourceWidth * scale))}px`,
            height: `${Math.max(1, Math.round(page.result.sourceHeight * scale))}px`,
        };
    }

    async saveCrop(page: ScanPage): Promise<void> {
        if (page.draftCorners.length !== 4) return;
        page.isProcessing = true;
        try {
            this.setPageResult(page, await this.scannerService.cropImage(page.file, page.draftCorners));
            page.isEditingCrop = false;
            this.invalidatePdf();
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
                const rotatedFile = new File([imageBlob], page.file.name, { type: 'image/jpeg' });
                URL.revokeObjectURL(page.sourceUrl);
                page.file = rotatedFile;
                page.sourceUrl = URL.createObjectURL(rotatedFile);
                this.setPageResult(page, {
                    ...page.result,
                    image: imageBlob,
                    width: canvas.width,
                    height: canvas.height,
                    sourceWidth: canvas.width,
                    sourceHeight: canvas.height,
                    corners: this.fullPageCorners(canvas.width, canvas.height),
                    corrected: false,
                });
                this.invalidatePdf();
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
        this.invalidatePdf();
    }

    removePage(id: number): void {
        const page = this.scanPages.find((item) => item.id === id);
        if (page) {
            URL.revokeObjectURL(page.sourceUrl);
            if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
        }
        this.scanPages = this.scanPages.filter((item) => item.id !== id);
        this.invalidatePdf();
    }

    async createScannedPdf(): Promise<void> {
        if (!this.canCreatePdf()) return;
        const pages: PdfPage[] = this.scanPages.map((page) => ({
            image: page.result!.image,
            width: page.result!.width,
            height: page.result!.height,
        }));

        this.generatedPdf = null;
        this.isCreatingPdf = true;
        try {
            this.generatedPdf = await this.scannerService.createPdf(pages, `skan-${Date.now()}.pdf`);
        } catch (error) {
            this.showError(error);
        } finally {
            this.isCreatingPdf = false;
            this.changeDetectorRef.markForCheck();
        }
    }

    canCreatePdf(): boolean {
        return this.scanPages.length > 0 && !this.isProcessingImages() &&
            !this.scanPages.some((page) => page.isProcessing || !page.result) && !this.isCreatingPdf;
    }

    continueToUpload(): void {
        if (!this.generatedPdf) return;
        this.pendingUpload.set(this.generatedPdf);
        void this.router.navigate(['/dashboard/documents/upload']);
    }

    clearScan(): void {
        this.releasePageUrls();
        this.scanPages = [];
        this.generatedPdf = null;
        this.isProcessingImages.set(false);
        this.draggingCorner = null;
    }

    private async processPage(page: ScanPage): Promise<void> {
        if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
        page.previewUrl = null;
        page.result = null;
        try {
            const result = await this.scannerService.processImage(page.file, this.autoCorrectEdges);
            this.setPageResult(page, result);
            if (this.autoCorrectEdges && !result.corrected) {
                this.snackBar.open('Nie wykryto krawędzi. Użyto całego zdjęcia.', 'Zamknij', { duration: 3500 });
            }
        } catch (error) {
            this.showError(error);
        } finally {
            page.isProcessing = false;
            this.changeDetectorRef.markForCheck();
        }
    }

    private setPageResult(page: ScanPage, result: ScanResult): void {
        if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
        page.result = result;
        page.previewUrl = URL.createObjectURL(result.image);
    }

    private invalidatePdf(): void {
        this.generatedPdf = null;
    }

    private fullPageCorners(width: number, height: number): ScanCorner[] {
        return [
            { x: 0, y: 0 },
            { x: width, y: 0 },
            { x: width, y: height },
            { x: 0, y: height },
        ];
    }

    private releasePageUrls(): void {
        this.scanPages.forEach((page) => {
            URL.revokeObjectURL(page.sourceUrl);
            if (page.previewUrl) URL.revokeObjectURL(page.previewUrl);
        });
    }

    private showError(error: unknown): void {
        const message = error instanceof Error ? error.message : 'Nie udało się przetworzyć zdjęcia.';
        this.snackBar.open(message, 'Zamknij', { duration: 6000 });
    }
}