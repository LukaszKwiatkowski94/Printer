import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Document } from '../../models/document.model';
import { DocumentService } from '../../services/document.service';
import { DocumentScannerService, ScanResult } from '../../services/document-scanner.service';
import { DocumentUploadComponent } from './document-upload.component';

const scanResult = (): ScanResult => ({
    image: new Blob(['corrected'], { type: 'image/jpeg' }),
    width: 100,
    height: 140,
    sourceWidth: 120,
    sourceHeight: 160,
    corners: [
        { x: 10, y: 10 },
        { x: 110, y: 10 },
        { x: 110, y: 150 },
        { x: 10, y: 150 },
    ],
    corrected: true,
});

describe('DocumentUploadComponent scanner flow', () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    let scannerService: {
        processImage: ReturnType<typeof vi.fn>;
        cropImage: ReturnType<typeof vi.fn>;
        createPdf: ReturnType<typeof vi.fn>;
    };
    let documentService: { uploadDocument: ReturnType<typeof vi.fn> };
    let fixture: ComponentFixture<DocumentUploadComponent>;
    let component: DocumentUploadComponent;

    beforeEach(async () => {
        let objectUrlNumber = 0;
        Object.defineProperty(URL, 'createObjectURL', {
            configurable: true,
            value: vi.fn(() => `blob:test-${objectUrlNumber++}`),
        });
        Object.defineProperty(URL, 'revokeObjectURL', {
            configurable: true,
            value: vi.fn(),
        });

        scannerService = {
            processImage: vi.fn(),
            cropImage: vi.fn(),
            createPdf: vi.fn(),
        };
        documentService = { uploadDocument: vi.fn().mockReturnValue(of({ message: 'ok', document: {} as Document })) };

        await TestBed.configureTestingModule({
            imports: [DocumentUploadComponent],
            providers: [
                { provide: DocumentScannerService, useValue: scannerService },
                { provide: DocumentService, useValue: documentService },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                { provide: Router, useValue: { navigate: vi.fn() } },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(DocumentUploadComponent);
        component = fixture.componentInstance;
        fixture.autoDetectChanges();
    });

    afterEach(() => {
        if (originalCreateObjectURL) {
            Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: originalCreateObjectURL });
        } else {
            Reflect.deleteProperty(URL, 'createObjectURL');
        }
        if (originalRevokeObjectURL) {
            Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: originalRevokeObjectURL });
        } else {
            Reflect.deleteProperty(URL, 'revokeObjectURL');
        }
    });

    it('processes selected images with the automatic correction setting', async () => {
        scannerService.processImage.mockResolvedValue(scanResult());
        const image = new File(['page'], 'page.png', { type: 'image/png' });

        await component.addScanFiles([image]);
        await fixture.whenStable();

        expect(scannerService.processImage).toHaveBeenLastCalledWith(image, true);
        expect(component.scanPages).toHaveLength(1);
        expect(component.scanPages[0].previewUrl).toContain('blob:test-');
        expect(fixture.nativeElement.querySelector('.scanner-status')).toBeNull();

        await component.onAutoCorrectionChange({ target: { checked: false } } as unknown as Event);
        expect(scannerService.processImage).toHaveBeenLastCalledWith(image, false);
    });

    it('enables PDF creation after all pages finish processing', async () => {
        scannerService.processImage.mockResolvedValue(scanResult());
        await component.addScanFiles([new File(['page'], 'page.jpg', { type: 'image/jpeg' })]);
        await fixture.whenStable();
        fixture.detectChanges();

        const pdfButton = fixture.nativeElement.querySelector('.scan-footer button') as HTMLButtonElement;
        expect(pdfButton.disabled).toBe(false);
    });

    it('rotates a page and refreshes the preview after async image work', async () => {
        scannerService.processImage.mockResolvedValue(scanResult());
        await component.addScanFiles([new File(['page'], 'page.jpg', { type: 'image/jpeg' })]);
        const page = component.scanPages[0];
        const previousPreviewUrl = page.previewUrl;
        const originalResult = page.result;
        fixture.detectChanges();
        const preview = fixture.nativeElement.querySelector('.page-preview') as HTMLImageElement;
        const previousPreviewSrc = preview.getAttribute('src');
        const rotatedBlob = new Blob(['rotated'], { type: 'image/jpeg' });
        const context = {
            translate: vi.fn(),
            rotate: vi.fn(),
            drawImage: vi.fn(),
        };
        const canvas = {
            width: 0,
            height: 0,
            getContext: vi.fn(() => context),
            toBlob: (callback: BlobCallback) => callback(rotatedBlob),
        };
        class MockImage {
            naturalWidth = 100;
            naturalHeight = 140;
            decode = vi.fn().mockResolvedValue(undefined);
            src = '';
        }
        const originalCreateElement = document.createElement.bind(document);
        const createElement = vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
            if (tagName === 'canvas') return canvas as unknown as HTMLCanvasElement;
            return originalCreateElement(tagName);
        });
        vi.stubGlobal('Image', MockImage);

        await component.rotatePage(page);
        await fixture.whenStable();

        expect(context.rotate).toHaveBeenCalledWith(Math.PI / 2);
        expect(page.result?.image).toBe(rotatedBlob);
        expect(page.result?.width).toBe(originalResult?.height);
        expect(page.result?.height).toBe(originalResult?.width);
        expect(page.previewUrl).not.toBe(previousPreviewUrl);
        expect(preview.getAttribute('src')).not.toBe(previousPreviewSrc);

        createElement.mockRestore();
        vi.unstubAllGlobals();
    });

    it('waits for the user to upload a generated PDF', async () => {
        scannerService.processImage.mockResolvedValue(scanResult());
        const firstPdf = new File(['%PDF-1'], 'scan-1.pdf', { type: 'application/pdf' });
        const updatedPdf = new File(['%PDF-2'], 'scan-2.pdf', { type: 'application/pdf' });
        scannerService.createPdf.mockResolvedValueOnce(firstPdf).mockResolvedValueOnce(updatedPdf);

        await component.addScanFiles([
            new File(['page-1'], 'page-1.jpg', { type: 'image/jpeg' }),
            new File(['page-2'], 'page-2.jpg', { type: 'image/jpeg' }),
        ]);
        await component.createScannedPdf();

        expect(component.selectedFile).toBe(firstPdf);
        expect(documentService.uploadDocument).not.toHaveBeenCalled();

        component.movePage(1, -1);
        expect(component.selectedFile).toBeNull();

        await component.createScannedPdf();
        expect(component.selectedFile).toBe(updatedPdf);
        component.onUpload();
        expect(documentService.uploadDocument).toHaveBeenCalledWith(updatedPdf);
    });
});

describe('DocumentScannerService OpenCV compatibility', () => {
    it('awaits the OpenCV promise before using the runtime', async () => {
        const runtime = {
            Mat: class { },
            CV_8UC4: 7,
            imread: vi.fn(),
        };
        const service = new DocumentScannerService();
        const internals = service as unknown as {
            resolveOpenCv: (value: Promise<typeof runtime>) => Promise<typeof runtime>;
        };

        await expect(internals.resolveOpenCv(Promise.resolve(runtime))).resolves.toBe(runtime);
    });

    it('builds a matrix from canvas pixels when the runtime does not expose imread', () => {
        type TestMatrix = { data: Uint8Array; delete: () => void };
        type TestCvRuntime = {
            Mat: {
                new(): TestMatrix;
                new(rows: number, cols: number, type: number): TestMatrix;
            };
            CV_8UC4: number;
            imread?: (source: HTMLCanvasElement) => TestMatrix;
        };

        const imageData = { data: new Uint8ClampedArray([1, 2, 3, 4, 5, 6, 7, 8]) } as ImageData;
        const context = { getImageData: vi.fn(() => imageData) };
        const canvas = {
            width: 20,
            height: 30,
            getContext: vi.fn(() => context),
        } as unknown as HTMLCanvasElement;
        class FakeMat implements TestMatrix {
            data = new Uint8Array(20 * 30 * 4);
            delete = vi.fn();

            constructor(rows?: number, cols?: number, type?: number) {
                if (rows !== undefined) expect([rows, cols, type]).toEqual([30, 20, 7]);
            }
        }
        const runtime: TestCvRuntime = {
            Mat: FakeMat,
            CV_8UC4: 7,
        };
        const service = new DocumentScannerService();
        const internals = service as unknown as {
            installImageReader: (cv: TestCvRuntime) => void;
        };

        internals.installImageReader(runtime);

        const matrix = runtime.imread?.(canvas);
        expect(matrix).toBeInstanceOf(FakeMat);
        expect(context.getImageData).toHaveBeenCalledWith(0, 0, 20, 30);
        expect(matrix?.data.slice(0, imageData.data.length)).toEqual(new Uint8Array(imageData.data));
    });
});