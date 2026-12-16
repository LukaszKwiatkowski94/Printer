import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Document } from '../../models/document.model';
import { DocumentService } from '../../services/document.service';
import { PendingUploadService } from '../../services/pending-upload.service';
import { LanguageService } from '../../services/language.service';
import { DocumentUploadComponent } from './document-upload.component';

describe('DocumentUploadComponent', () => {
    let fixture: ComponentFixture<DocumentUploadComponent>;
    let component: DocumentUploadComponent;
    let pendingUpload: PendingUploadService;
    let documentService: { uploadDocument: ReturnType<typeof vi.fn> };
    let router: { navigate: ReturnType<typeof vi.fn> };

    beforeEach(async () => {
        pendingUpload = new PendingUploadService();
        documentService = {
            uploadDocument: vi.fn().mockReturnValue(of({ message: 'ok', document: {} as Document })),
        };
        router = { navigate: vi.fn() };

        await TestBed.configureTestingModule({
            imports: [DocumentUploadComponent],
            providers: [
                { provide: DocumentService, useValue: documentService },
                { provide: PendingUploadService, useValue: pendingUpload },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                { provide: Router, useValue: router },
                { provide: LanguageService, useValue: { translate: (key: string) => ({ 'upload.scannerPrompt': 'Masz zdjęcia stron do połączenia?', 'dashboard.scan': 'Skanuj do PDF', 'upload.removeFile': 'Usuń wybrany plik', 'common.cancel': 'Anuluj' } as Record<string, string>)[key] ?? key } },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(DocumentUploadComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('consumes a generated PDF but waits for explicit upload confirmation', () => {
        fixture.destroy();
        const pdf = new File(['%PDF'], 'scan.pdf', { type: 'application/pdf' });
        pendingUpload.set(pdf);
        fixture = TestBed.createComponent(DocumentUploadComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        expect(component.selectedFile).toBe(pdf);
        expect(pendingUpload.consume()).toBeNull();
        expect(documentService.uploadDocument).not.toHaveBeenCalled();
        expect(fixture.nativeElement.querySelector('.file-remove-button')).toBeTruthy();

        component.onUpload();

        expect(documentService.uploadDocument).toHaveBeenCalledWith(pdf);
        expect(router.navigate).toHaveBeenCalledWith(['/dashboard/documents']);
    });

    it('shows the separate scanner entry from upload', () => {
        const scannerLink = fixture.nativeElement.querySelector('.scanner-link');
        expect(scannerLink?.textContent).toContain('Skanuj do PDF');
    });
});
