import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';
import { DocumentScannerService, ScanResult } from '../../services/document-scanner.service';
import { PendingUploadService } from '../../services/pending-upload.service';
import { DocumentScanComponent } from './document-scan.component';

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

describe('DocumentScanComponent', () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    let fixture: ComponentFixture<DocumentScanComponent>;
    let component: DocumentScanComponent;
    let pendingUpload: PendingUploadService;
    let scannerService: {
        processImage: ReturnType<typeof vi.fn>;
        cropImage: ReturnType<typeof vi.fn>;
        createPdf: ReturnType<typeof vi.fn>;
    };
    let router: { navigate: ReturnType<typeof vi.fn> };

    beforeEach(async () => {
        let objectUrlNumber = 0;
        Object.defineProperty(URL, 'createObjectURL', {
            configurable: true,
            value: vi.fn(() => `blob:scan-${objectUrlNumber++}`),
        });
        Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });

        pendingUpload = new PendingUploadService();
        scannerService = {
            processImage: vi.fn().mockResolvedValue(scanResult()),
            cropImage: vi.fn(),
            createPdf: vi.fn(),
        };
        router = { navigate: vi.fn() };

        await TestBed.configureTestingModule({
            imports: [DocumentScanComponent],
            providers: [
                { provide: DocumentScannerService, useValue: scannerService },
                { provide: PendingUploadService, useValue: pendingUpload },
                { provide: Router, useValue: router },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(DocumentScanComponent);
        component = fixture.componentInstance;
        fixture.autoDetectChanges();
    });

    afterEach(() => {
        fixture.destroy();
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

    it('enables PDF creation after all pages finish processing', async () => {
        await component.addFiles([new File(['page'], 'page.jpg', { type: 'image/jpeg' })]);
        await fixture.whenStable();
        fixture.detectChanges();

        const button = fixture.nativeElement.querySelector('.scan-footer button') as HTMLButtonElement;
        expect(button.disabled).toBe(false);
    });

    it('fits the crop overlay to the source ratio on phone-sized viewports', () => {
        const originalWidth = window.innerWidth;
        const originalHeight = window.innerHeight;
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
        component.scanPages = [{
            id: 1,
            file: new File(['page'], 'page.jpg', { type: 'image/jpeg' }),
            sourceUrl: 'blob:source',
            result: scanResult(),
            previewUrl: 'blob:preview',
            draftCorners: [],
            isProcessing: false,
            isEditingCrop: false,
        }];

        try {
            const page = component.scanPages[0];
            const style = component.cropStageStyle(page);
            const width = Number.parseFloat(style.width);
            const height = Number.parseFloat(style.height);

            expect(width).toBeLessThanOrEqual(342);
            expect(width / height).toBeCloseTo(page.result!.sourceWidth / page.result!.sourceHeight, 2);
        } finally {
            Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
            Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight });
        }
    });

    it('hands a generated PDF to upload only after the user continues', async () => {
        const pdf = new File(['%PDF'], 'scan.pdf', { type: 'application/pdf' });
        scannerService.createPdf.mockResolvedValue(pdf);
        component.scanPages = [{
            id: 1,
            file: new File(['page'], 'page.jpg', { type: 'image/jpeg' }),
            sourceUrl: 'blob:source',
            result: scanResult(),
            previewUrl: 'blob:preview',
            draftCorners: [],
            isProcessing: false,
            isEditingCrop: false,
        }];

        await component.createScannedPdf();

        expect(component.generatedPdf).toBe(pdf);
        expect(pendingUpload.consume()).toBeNull();

        component.continueToUpload();

        expect(pendingUpload.consume()).toBe(pdf);
        expect(router.navigate).toHaveBeenCalledWith(['/dashboard/documents/upload']);
    });

    it('updates the visible preview after asynchronous rotation', async () => {
        scannerService.processImage.mockResolvedValue(scanResult());
        await component.addFiles([new File(['page'], 'page.jpg', { type: 'image/jpeg' })]);
        await fixture.whenStable();
        fixture.detectChanges();
        const page = component.scanPages[0];
        const preview = fixture.nativeElement.querySelector('.page-preview') as HTMLImageElement;
        const oldPreviewSrc = preview.getAttribute('src');
        const oldResult = page.result;
        const rotatedBlob = new Blob(['rotated'], { type: 'image/jpeg' });
        const context = { translate: vi.fn(), rotate: vi.fn(), drawImage: vi.fn() };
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
        expect(page.result?.width).toBe(oldResult?.height);
        expect(page.result?.height).toBe(oldResult?.width);
        expect(page.file.type).toBe('image/jpeg');
        expect(preview.getAttribute('src')).not.toBe(oldPreviewSrc);

        createElement.mockRestore();
        vi.unstubAllGlobals();
    });
});
