import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Document, DocumentResponse, DocumentLog } from '../models/document.model';
import { PrinterSettings } from '../models/auth.model';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class DocumentService {
    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    /**
     * Get all documents for authenticated user
     */
    getDocuments(): Observable<{ documents: Document[] }> {
        return this.http.get<{ documents: Document[] }>(`${this.apiUrl}/documents`);
    }

    /**
     * Get single document details
     */
    getDocument(id: number): Observable<{ document: Document }> {
        return this.http.get<{ document: Document }>(`${this.apiUrl}/documents/${id}`);
    }

    /**
     * Upload new document
     */
    uploadDocument(file: File): Observable<{ message: string; document: Document }> {
        const formData = new FormData();
        formData.append('document', file);
        return this.http.post<{ message: string; document: Document }>(
            `${this.apiUrl}/documents`,
            formData
        );
    }

    /**
     * Delete document
     */
    deleteDocument(id: number): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`${this.apiUrl}/documents/${id}`);
    }

    /**
     * Download document file
     */
    downloadDocument(id: number, filename: string): void {
        this.getDocumentFile(id).subscribe((blob) => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            window.URL.revokeObjectURL(url);
        });
    }

    /** Retrieve a protected document as a Blob for inline preview. */
    getDocumentFile(id: number): Observable<Blob> {
        return this.http.get(`${this.apiUrl}/documents/${id}/download`, {
            responseType: 'blob'
        });
    }

    getPrinterSettings(): Observable<PrinterSettings> {
        return this.http.get<PrinterSettings>(`${this.apiUrl}/user/printer-settings`);
    }

    /**
     * Send document to printer
     */
    sendToPrinter(id: number, printerSettingId?: number): Observable<{ message: string; document: Document }> {
        return this.http.post<{ message: string; document: Document }>(
            `${this.apiUrl}/documents/${id}/print`,
            printerSettingId ? { printer_setting_id: printerSettingId } : {}
        );
    }

    /**
     * Get document send logs
     */
    getDocumentLogs(id: number): Observable<{ logs: DocumentLog[] }> {
        return this.http.get<{ logs: DocumentLog[] }>(`${this.apiUrl}/documents/${id}/logs`);
    }
}
