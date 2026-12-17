export interface User {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
    is_admin: boolean;
    activated_at?: string | null;
    created_at: string;
    updated_at: string;
}

export interface AuthResponse {
    message: string;
    user: User;
    token?: string;
    pending_activation?: boolean;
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

export interface PrinterSetting {
    id: number;
    user_id: number;
    name: string;
    email: string;
    include_email_body: boolean;
    created_at: string;
    updated_at: string;
}

export interface PrinterSettings {
    printer_settings: PrinterSetting[];
}

export interface PrinterSettingRequest {
    name: string;
    email: string;
    include_email_body: boolean;
}
