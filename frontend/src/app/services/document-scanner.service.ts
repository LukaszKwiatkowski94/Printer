import { Injectable } from '@angular/core';

export interface ScanCorner {
  x: number;
  y: number;
}

export interface ScanResult {
  image: Blob;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  corners: ScanCorner[];
  corrected: boolean;
}

export interface PdfPage {
  image: Blob;
  width: number;
  height: number;
}

interface CvMat {
  data: Uint8Array;
  delete(): void;
}

interface CvRuntime {
  Mat: {
    new(): CvMat;
    new(rows: number, cols: number, type: number): CvMat;
  };
  imread?: (source: HTMLCanvasElement) => CvMat;
  CV_8UC4: number;
}

interface CvFactory {
  (): Promise<CvRuntime>;
}

interface JscanifyCornerSet {
  topLeftCorner: ScanCorner;
  topRightCorner: ScanCorner;
  bottomLeftCorner: ScanCorner;
  bottomRightCorner: ScanCorner;
}

interface JscanifyInstance {
  findPaperContour(image: CvMat): CvMat | null;
  getCornerPoints(contour: CvMat): JscanifyCornerSet;
  extractPaper(
    image: HTMLCanvasElement,
    resultWidth: number,
    resultHeight: number,
    cornerPoints?: JscanifyCornerSet
  ): HTMLCanvasElement | null;
}

interface ScannerWindow extends Window {
  cv?: CvRuntime | CvFactory | Promise<CvRuntime>;
  jscanify?: new () => JscanifyInstance;
}

const MAX_IMAGE_DIMENSION = 2800;
const MAX_PDF_SIZE = 10 * 1024 * 1024;
const JPEG_QUALITY = 0.9;

@Injectable({ providedIn: 'root' })
export class DocumentScannerService {
  private runtimePromise: Promise<{ cv: CvRuntime; scanner: JscanifyInstance }> | null = null;

  async processImage(file: File, autoCorrect: boolean): Promise<ScanResult> {
    const source = await this.loadCanvas(file);
    const fullPageCorners = this.fullPageCorners(source.width, source.height);

    if (!autoCorrect) {
      return this.toResult(source, source.width, source.height, fullPageCorners, false);
    }

    try {
      const { cv, scanner } = await this.getRuntime();
      const image = this.readCanvas(cv, source);
      let contour: CvMat | null = null;

      try {
        contour = scanner.findPaperContour(image);
        if (!contour) {
          return this.toResult(source, source.width, source.height, fullPageCorners, false);
        }

        const detected = scanner.getCornerPoints(contour);
        const corners = this.orderCorners(detected);
        return this.crop(source, corners, scanner);
      } finally {
        contour?.delete();
        image.delete();
      }
    } catch (error) {
      throw error;
    }
  }

  async cropImage(file: File, corners: ScanCorner[]): Promise<ScanResult> {
    const source = await this.loadCanvas(file);
    const { scanner } = await this.getRuntime();
    return this.crop(source, corners, scanner);
  }

  async createPdf(pages: PdfPage[], filename: string): Promise<File> {
    if (pages.length === 0) {
      throw new Error('Dodaj co najmniej jedną stronę.');
    }

    const { jsPDF } = await import('jspdf');
    const compressionLevels = [
      { maxDimension: 2400, quality: 0.82 },
      { maxDimension: 2000, quality: 0.72 },
      { maxDimension: 1600, quality: 0.62 },
      { maxDimension: 1200, quality: 0.52 },
    ];

    for (const compression of compressionLevels) {
      const firstOrientation = pages[0].width > pages[0].height ? 'landscape' : 'portrait';
      const pdf = new jsPDF({
        orientation: firstOrientation,
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      for (const [index, page] of pages.entries()) {
        if (index > 0) {
          const orientation = page.width > page.height ? 'landscape' : 'portrait';
          pdf.addPage('a4', orientation);
        }

        const canvas = await this.canvasFromBlob(page.image, compression.maxDimension);
        const imageData = canvas.toDataURL('image/jpeg', compression.quality);
        const isLandscape = page.width > page.height;
        const pageWidth = isLandscape ? 297 : 210;
        const pageHeight = isLandscape ? 210 : 297;
        const margin = 8;
        const scale = Math.min(
          (pageWidth - margin * 2) / page.width,
          (pageHeight - margin * 2) / page.height
        );
        const imageWidth = page.width * scale;
        const imageHeight = page.height * scale;

        pdf.addImage(
          imageData,
          'JPEG',
          (pageWidth - imageWidth) / 2,
          (pageHeight - imageHeight) / 2,
          imageWidth,
          imageHeight,
          undefined,
          'FAST'
        );
      }

      const blob = pdf.output('blob');
      if (blob.size <= MAX_PDF_SIZE) {
        return new File([blob], filename, { type: 'application/pdf' });
      }
    }

    throw new Error('PDF przekracza limit 10 MB nawet po kompresji. Usuń strony lub użyj mniejszych zdjęć.');
  }

  private async getRuntime(): Promise<{ cv: CvRuntime; scanner: JscanifyInstance }> {
    if (!this.runtimePromise) {
      this.runtimePromise = this.loadRuntime().catch((error: unknown) => {
        this.runtimePromise = null;
        throw error;
      });
    }

    return this.runtimePromise;
  }

  private async loadRuntime(): Promise<{ cv: CvRuntime; scanner: JscanifyInstance }> {
    await this.loadScript('document-scanner-opencv', 'assets/document-scanner/opencv.js');
    const scannerWindow = window as ScannerWindow;
    const cvExport = scannerWindow.cv;
    if (!cvExport) {
      throw new Error('OpenCV nie udostępniło runtime.');
    }
    const cv = await this.resolveOpenCv(cvExport);
    this.installImageReader(cv);
    scannerWindow.cv = cv;

    await this.loadScript('document-scanner-jscanify', 'assets/document-scanner/jscanify.js');

    if (!scannerWindow.jscanify) {
      throw new Error('Skaner nie jest dostępny w tej przeglądarce.');
    }
    return { cv, scanner: new scannerWindow.jscanify() };
  }

  private installImageReader(cv: CvRuntime): void {
    if (typeof cv.imread === 'function') return;
    if (typeof cv.CV_8UC4 !== 'number') {
      throw new Error('Ta wersja OpenCV nie obsługuje odczytu obrazów z canvasu.');
    }

    cv.imread = (source: HTMLCanvasElement) => {
      const context = source.getContext('2d', { willReadFrequently: true });
      if (!context) {
        throw new Error('Nie można odczytać obrazu z canvasu.');
      }
      const pixels = context.getImageData(0, 0, source.width, source.height);
      const matrix = new cv.Mat(source.height, source.width, cv.CV_8UC4);
      matrix.data.set(pixels.data);
      return matrix;
    };
  }

  private readCanvas(cv: CvRuntime, source: HTMLCanvasElement): CvMat {
    if (!cv.imread) throw new Error('Brak obsługi obrazu canvas w OpenCV.');
    return cv.imread(source);
  }

  private resolveOpenCv(runtime: CvRuntime | CvFactory | Promise<CvRuntime>): Promise<CvRuntime> {
    if (typeof runtime === 'function') {
      return this.withOpenCvTimeout(runtime());
    }
    if (typeof runtime === 'object' && 'then' in runtime && typeof runtime.then === 'function') {
      return this.withOpenCvTimeout(Promise.resolve(runtime));
    }
    return Promise.resolve(runtime);
  }

  private withOpenCvTimeout(runtime: Promise<CvRuntime>): Promise<CvRuntime> {
    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('Ładowanie OpenCV trwało zbyt długo.')), 30000);
      runtime.then(
        (cv) => {
          window.clearTimeout(timeout);
          resolve(cv);
        },
        (error: unknown) => {
          window.clearTimeout(timeout);
          reject(error);
        }
      );
    });
  }

  private loadScript(id: string, source: string): Promise<HTMLScriptElement> {
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) return Promise.resolve(existing);

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.id = id;
      script.src = new URL(source, document.baseURI).toString();
      script.async = true;
      script.onload = () => resolve(script);
      script.onerror = () => {
        script.remove();
        reject(new Error(`Nie udało się załadować skryptu ${source}.`));
      };
      document.head.appendChild(script);
    });
  }

  private async loadCanvas(file: File): Promise<HTMLCanvasElement> {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();

      const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Nie można przetworzyć obrazu w tej przeglądarce.');
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas;
    } catch {
      throw new Error(`Nie można otworzyć obrazu „${file.name}”. Wybierz plik JPG, PNG lub WebP.`);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private async crop(source: HTMLCanvasElement, corners: ScanCorner[], scanner: JscanifyInstance): Promise<ScanResult> {
    const width = Math.max(
      1,
      Math.round((this.distance(corners[0], corners[1]) + this.distance(corners[3], corners[2])) / 2)
    );
    const height = Math.max(
      1,
      Math.round((this.distance(corners[0], corners[3]) + this.distance(corners[1], corners[2])) / 2)
    );
    const cornerPoints: JscanifyCornerSet = {
      topLeftCorner: corners[0],
      topRightCorner: corners[1],
      bottomRightCorner: corners[2],
      bottomLeftCorner: corners[3],
    };
    const cropped = scanner.extractPaper(source, width, height, cornerPoints);
    if (!cropped) {
      throw new Error('Nie udało się skorygować krawędzi.');
    }
    return this.toResult(cropped, source.width, source.height, corners, true);
  }

  private async toResult(
    canvas: HTMLCanvasElement,
    sourceWidth: number,
    sourceHeight: number,
    corners: ScanCorner[],
    corrected: boolean
  ): Promise<ScanResult> {
    return {
      image: await this.canvasToBlob(canvas),
      width: canvas.width,
      height: canvas.height,
      sourceWidth,
      sourceHeight,
      corners,
      corrected,
    };
  }

  private fullPageCorners(width: number, height: number): ScanCorner[] {
    return [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: width, y: height },
      { x: 0, y: height },
    ];
  }

  private orderCorners(corners: JscanifyCornerSet): ScanCorner[] {
    return [
      corners.topLeftCorner,
      corners.topRightCorner,
      corners.bottomRightCorner,
      corners.bottomLeftCorner,
    ];
  }

  private distance(first: ScanCorner, second: ScanCorner): number {
    return Math.hypot(first.x - second.x, first.y - second.y);
  }

  private canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Nie udało się przygotować obrazu.'));
        }
      }, 'image/jpeg', JPEG_QUALITY);
    });
  }

  private async canvasFromBlob(blob: Blob, maxDimension: number): Promise<HTMLCanvasElement> {
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Nie można przetworzyć obrazu w tej przeglądarce.');
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}