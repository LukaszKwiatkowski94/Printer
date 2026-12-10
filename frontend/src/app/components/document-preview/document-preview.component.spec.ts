import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Document } from '../../models/document.model';
import { DocumentService } from '../../services/document.service';
import { DocumentPreviewComponent } from './document-preview.component';

const sampleDocument: Document = {
    id: 12,
    user_id: 3,
    filename: 'scan.pdf',
    file_path: 'documents/user_3/scan.pdf',
    status: 'uploaded',
    created_at: '2026-11-16T12:00:00Z',
    updated_at: '2026-11-16T12:00:00Z',
    logs: [],
};

describe('DocumentPreviewComponent', () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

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

    it('renders a PDF blob inline and uses logs included with the document', async () => {
        Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:preview-pdf') });
        const documentService = {
            getDocument: vi.fn().mockReturnValue(of({ document: sampleDocument })),
            getDocumentFile: vi.fn().mockReturnValue(of(new Blob(['%PDF'], { type: 'application/pdf' }))),
            getDocumentLogs: vi.fn(),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentPreviewComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '12' } } } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentPreviewComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.pdf-viewer')).toBeTruthy();
        expect(fixture.nativeElement.querySelector('.loading')).toBeNull();
        expect(documentService.getDocumentLogs).not.toHaveBeenCalled();
    });

    it('renders an image inline and revokes its object URL on destroy', async () => {
        const createObjectURL = vi.fn(() => 'blob:preview-image');
        const revokeObjectURL = vi.fn();
        Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
        Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
        const documentService = {
            getDocument: vi.fn().mockReturnValue(of({ document: { ...sampleDocument, filename: 'photo.jpg' } })),
            getDocumentFile: vi.fn().mockReturnValue(of(new Blob(['image'], { type: 'image/jpeg' }))),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentPreviewComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '12' } } } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentPreviewComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const image = fixture.nativeElement.querySelector('.image-viewer') as HTMLImageElement;
        expect(image).toBeTruthy();
        expect(image.getAttribute('src')).toBe('blob:preview-image');

        fixture.destroy();
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview-image');
    });

    it('stops loading when the route has no valid document ID', async () => {
        const documentService = { getDocument: vi.fn(), getDocumentFile: vi.fn() };
        await TestBed.configureTestingModule({
            imports: [DocumentPreviewComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentPreviewComponent);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.loading')).toBeNull();
        expect(fixture.nativeElement.querySelector('.not-found')).toBeTruthy();
        expect(documentService.getDocument).not.toHaveBeenCalled();
    });

    it('shows a file error without leaving the document loading spinner', async () => {
        Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:unused') });
        const documentService = {
            getDocument: vi.fn().mockReturnValue(of({ document: sampleDocument })),
            getDocumentFile: vi.fn().mockReturnValue(throwError(() => new Error('offline'))),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentPreviewComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '12' } } } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentPreviewComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.file-preview-error')).toBeTruthy();
        expect(fixture.nativeElement.querySelector('.loading')).toBeNull();
    });
});
