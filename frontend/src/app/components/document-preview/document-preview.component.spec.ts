import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject, throwError } from 'rxjs';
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
                { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '12' })) } },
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
                { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '12' })) } },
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
                { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } },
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
                { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '12' })) } },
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

    it('renders document details after a delayed HTTP response without another click', async () => {
        const detailResponse = new Subject<{ document: Document }>();
        const documentService = {
            getDocument: vi.fn().mockReturnValue(detailResponse),
            getDocumentFile: vi.fn().mockReturnValue(of(new Blob(['doc'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentPreviewComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '12' })) } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentPreviewComponent);
        fixture.autoDetectChanges();
        expect(fixture.nativeElement.querySelector('.loading')).toBeTruthy();

        detailResponse.next({ document: sampleDocument });
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('.loading')).toBeNull();
        expect(fixture.nativeElement.querySelector('.document-info mat-card-title')?.textContent).toContain(sampleDocument.filename);
    });

    it('loads a new document when the route ID changes without remounting', async () => {
        const params = new Subject<ParamMap>();
        const documentService = {
            getDocument: vi.fn((id: number) => of({ document: { ...sampleDocument, id, filename: `doc-${id}.docx` } })),
            getDocumentFile: vi.fn(),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentPreviewComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: ActivatedRoute, useValue: { paramMap: params.asObservable() } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentPreviewComponent);
        fixture.autoDetectChanges();
        params.next(convertToParamMap({ id: '12' }));
        await fixture.whenStable();
        params.next(convertToParamMap({ id: '13' }));
        await fixture.whenStable();

        expect(documentService.getDocument).toHaveBeenCalledTimes(2);
        expect(documentService.getDocument).toHaveBeenLastCalledWith(13);
        expect(fixture.nativeElement.querySelector('.document-info mat-card-title')?.textContent).toContain('doc-13.docx');
    });

    it('asks before printing a document that already has a sent log', async () => {
        const sentDocument: Document = {
            ...sampleDocument,
            status: 'completed',
            logs: [{
                id: 1,
                document_id: sampleDocument.id,
                status: 'sent',
                sent_at: sampleDocument.created_at,
                error_message: null,
                created_at: sampleDocument.created_at,
            }],
        };
        const documentService = {
            getDocument: vi.fn().mockReturnValue(of({ document: { ...sentDocument, filename: 'report.docx' } })),
            getDocumentFile: vi.fn(),
            getPrinterSettings: vi.fn().mockReturnValue(of({ printer_settings: [{ id: 7, user_id: 3, name: 'Drukarka biuro', email: 'printer@example.com', include_email_body: true, created_at: '', updated_at: '' }] })),
            sendToPrinter: vi.fn().mockReturnValue(of({})),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentPreviewComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '12' })) } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        }).compileComponents();
        const fixture = TestBed.createComponent(DocumentPreviewComponent);
        const component = fixture.componentInstance;
        component.document = sentDocument;
        component.logs = sentDocument.logs ?? [];
        const confirmPrint = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
        vi.stubGlobal('confirm', confirmPrint);

        component.onPrint();
        expect(documentService.sendToPrinter).not.toHaveBeenCalled();
        component.onPrint();
        expect(documentService.sendToPrinter).toHaveBeenCalledWith(sentDocument.id, 7);

        vi.unstubAllGlobals();
        fixture.destroy();
    });
});
