export interface Document {
    id: number;
    user_id: number;
    filename: string;
    file_path: string;
    status: 'uploaded' | 'printing' | 'completed' | 'failed' | 'deleted';
    created_at: string;
    updated_at: string;
    logs?: DocumentLog[];
}

export interface DocumentLog {
    id: number;
    document_id: number;
    status: 'sent' | 'failed' | 'pending';
    sent_at: string | null;
    error_message: string | null;
    created_at: string;
}

export interface DocumentResponse {
    message?: string;
    document?: Document;
    documents?: Document[];
    error?: string;
    logs?: DocumentLog[];
}
