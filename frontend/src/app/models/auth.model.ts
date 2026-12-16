export interface User {
    id: number;
    name: string;
    email: string;
    created_at: string;
    updated_at: string;
}

export interface AuthResponse {
    message: string;
    user: User;
    token: string;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
}

export interface PrinterSettings {
    printer_emails: string[];
    include_email_body: boolean;
}

export interface UpdatePrinterSettingsRequest {
    printer_emails: string[];
    include_email_body: boolean;
}
