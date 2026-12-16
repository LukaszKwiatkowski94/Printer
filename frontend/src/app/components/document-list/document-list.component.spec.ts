import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { Document } from '../../models/document.model';
import { DocumentService } from '../../services/document.service';
import { LanguageService } from '../../services/language.service';

const languageService = {
    translate: (key: string) => ({
        'document.previewDocument': 'Podgląd dokumentu',
        'document.downloadDocument': 'Pobierz dokument',
        'document.printDocument': 'Wydrukuj dokument',
        'document.deleteDocument': 'Usuń dokument',
        'document.actionsFor': 'Akcje dla {{name}}',
        'document.loadError': 'Błąd ładowania dokumentów',
        'document.printConfirm': 'Ten dokument był już wysłany do drukowania. Czy chcesz wydrukować go ponownie?',
        'document.configurePrinter': 'Najpierw skonfiguruj drukarkę w ustawieniach',
        'document.printerLoadError': 'Nie udało się pobrać ustawień drukarki',
        'document.sent': 'Dokument przekazany serwerowi pocztowemu',
        'document.sendError': 'Błąd wysyłania dokumentu',
        'document.deleteConfirm': 'Czy na pewno chcesz usunąć ten dokument?',
        'document.deleted': 'Dokument usunięty',
        'document.deleteError': 'Błąd usuwania dokumentu',
        'common.close': 'Zamknij',
    } as Record<string, string>)[key] ?? key,
};
import { DocumentListComponent } from './document-list.component';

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

describe('DocumentListComponent', () => {
    it('renders reachable action icons in the mobile list', async () => {
        const documentService = {
            getDocuments: vi.fn().mockReturnValue(of({ documents: [sampleDocument] })),
            deleteDocument: vi.fn(),
            downloadDocument: vi.fn(),
            sendToPrinter: vi.fn(),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentListComponent],
            providers: [
                provideRouter([]),
                { provide: DocumentService, useValue: documentService },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                { provide: LanguageService, useValue: languageService },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentListComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const mobileList = fixture.nativeElement.querySelector('.mobile-document-list') as HTMLElement;
        const actions = mobileList.querySelectorAll('.mobile-actions button');
        expect(mobileList).toBeTruthy();
        expect(actions.length).toBe(4);
        expect(Array.from(actions).map((button) => button.getAttribute('aria-label'))).toEqual([
            'Podgląd dokumentu', 'Pobierz dokument', 'Wydrukuj dokument', 'Usuń dokument',
        ]);
    });

    it('renders documents when the HTTP response arrives without another user interaction', async () => {
        const response = new Subject<{ documents: Document[] }>();
        const documentService = {
            getDocuments: vi.fn().mockReturnValue(response),
            deleteDocument: vi.fn(),
            downloadDocument: vi.fn(),
            sendToPrinter: vi.fn(),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentListComponent],
            providers: [
                provideRouter([]),
                { provide: DocumentService, useValue: documentService },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                { provide: LanguageService, useValue: languageService },
            ],
        }).compileComponents();

        const fixture = TestBed.createComponent(DocumentListComponent);
        fixture.autoDetectChanges();
        expect(fixture.nativeElement.querySelector('.loading')).toBeTruthy();

        response.next({ documents: [sampleDocument] });
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('.loading')).toBeNull();
        expect(fixture.nativeElement.querySelector('.mobile-document-heading strong')?.textContent).toContain('scan.pdf');
    });

    it('asks before printing a document that was already sent', async () => {
        const documentService = {
            getDocuments: vi.fn().mockReturnValue(of({ documents: [sampleDocument] })),
            deleteDocument: vi.fn(),
            downloadDocument: vi.fn(),
            getPrinterSettings: vi.fn().mockReturnValue(of({ printer_settings: [{ id: 7, user_id: 3, name: 'Drukarka biuro', email: 'printer@example.com', include_email_body: true, created_at: '', updated_at: '' }] })),
            sendToPrinter: vi.fn().mockReturnValue(of({})),
        };
        await TestBed.configureTestingModule({
            imports: [DocumentListComponent],
            providers: [
                provideRouter([]),
                { provide: DocumentService, useValue: documentService },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                { provide: LanguageService, useValue: languageService },
            ],
        }).compileComponents();
        const fixture = TestBed.createComponent(DocumentListComponent);
        const component = fixture.componentInstance;
        const confirmPrint = vi.fn().mockReturnValue(false);
        vi.stubGlobal('confirm', confirmPrint);

        component.onPrint({
            ...sampleDocument, status: 'completed', logs: [{
                id: 1,
                document_id: sampleDocument.id,
                status: 'sent',
                sent_at: sampleDocument.created_at,
                error_message: null,
                created_at: sampleDocument.created_at,
            }]
        });
        expect(confirmPrint).toHaveBeenCalled();
        expect(documentService.sendToPrinter).not.toHaveBeenCalled();

        confirmPrint.mockReturnValue(true);
        component.onPrint({
            ...sampleDocument, status: 'completed', logs: [{
                id: 1,
                document_id: sampleDocument.id,
                status: 'sent',
                sent_at: sampleDocument.created_at,
                error_message: null,
                created_at: sampleDocument.created_at,
            }]
        });
        expect(documentService.sendToPrinter).toHaveBeenCalledWith(sampleDocument.id, 7);
        vi.unstubAllGlobals();
        fixture.destroy();
    });
});
