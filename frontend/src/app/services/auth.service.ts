import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, timeout } from 'rxjs';
import { AuthResponse, LoginRequest, PrinterSetting, PrinterSettingRequest, PrinterSettings, RegisterRequest, User } from '../models/auth.model';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private apiUrl = environment.apiUrl;
    private userSubject = new BehaviorSubject<User | null>(null);
    public user$ = this.userSubject.asObservable();

    private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
    public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

    constructor(private http: HttpClient) { }

    /**
     * Register new user
     */
    register(data: RegisterRequest): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, data);
    }

    /**
     * Login user
     */
    login(data: LoginRequest): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, data).pipe(
            tap((response) => {
                if (response.token) {
                    this.setToken(response.token);
                    this.userSubject.next(response.user);
                    this.isAuthenticatedSubject.next(true);
                }
            })
        );
    }

    /**
     * Get current authenticated user
     */
    me(): Observable<{ user: User }> {
        return this.http.get<{ user: User }>(`${this.apiUrl}/auth/me`).pipe(
            timeout(10000),
            tap((response) => {
                this.userSubject.next(response.user);
                this.isAuthenticatedSubject.next(true);
            })
        );
    }

    getCurrentUser(): User | null {
        return this.userSubject.value;
    }

    getAdminUsers(): Observable<{ users: User[] }> {
        return this.http.get<{ users: User[] }>(`${this.apiUrl}/admin/users`);
    }

    setUserActive(userId: number, isActive: boolean): Observable<{ message: string; user: User }> {
        return this.http.patch<{ message: string; user: User }>(
            `${this.apiUrl}/admin/users/${userId}/activation`,
            { is_active: isActive }
        );
    }

    getPrinterSettings(): Observable<PrinterSettings> {
        return this.http.get<PrinterSettings>(`${this.apiUrl}/user/printer-settings`);
    }

    createPrinterSetting(settings: PrinterSettingRequest): Observable<{ message: string; printer_setting: PrinterSetting }> {
        return this.http.post<{ message: string; printer_setting: PrinterSetting }>(
            `${this.apiUrl}/user/printer-settings`,
            settings
        );
    }

    updatePrinterSetting(id: number, settings: PrinterSettingRequest): Observable<{ message: string; printer_setting: PrinterSetting }> {
        return this.http.put<{ message: string; printer_setting: PrinterSetting }>(
            `${this.apiUrl}/user/printer-settings/${id}`,
            settings
        );
    }

    deletePrinterSetting(id: number): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`${this.apiUrl}/user/printer-settings/${id}`);
    }

    /**
     * Logout user
     */
    logout(): Observable<{ message: string }> {
        const token = this.getToken();

        this.clearToken();
        this.userSubject.next(null);
        this.isAuthenticatedSubject.next(false);

        return this.http.post<{ message: string }>(
            `${this.apiUrl}/auth/logout`,
            {},
            token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
        );
    }

    /**
     * Store token in localStorage
     */
    private setToken(token: string): void {
        localStorage.setItem('auth_token', token);
    }

    /**
     * Get token from localStorage
     */
    getToken(): string | null {
        return localStorage.getItem('auth_token');
    }

    /**
     * Clear token from localStorage
     */
    private clearToken(): void {
        localStorage.removeItem('auth_token');
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean {
        return !!this.getToken();
    }

    /**
     * Check authentication on service initialization
     */
    checkAuth(): void {
        const token = this.getToken();
        if (token) {
            this.isAuthenticatedSubject.next(true);
            // Fetch user info but don't block rendering
            this.me().subscribe({
                next: (response) => this.userSubject.next(response.user),
                error: () => {
                    this.clearToken();
                    this.userSubject.next(null);
                    this.isAuthenticatedSubject.next(false);
                }
            });
        }
    }
}
