import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type AppLanguage = 'pl' | 'en';

@Injectable({ providedIn: 'root' })
export class LanguageService {
    private readonly http = inject(HttpClient);
    private readonly translations: Record<AppLanguage, Record<string, string>> = {
        pl: {},
        en: {}
    };

    private readonly languageSubject = new BehaviorSubject<AppLanguage>(this.getInitialLanguage());
    readonly language$ = this.languageSubject.asObservable();

    constructor() {
        void this.loadLanguage(this.languageSubject.value);
    }

    get currentLanguage(): AppLanguage {
        return this.languageSubject.value;
    }

    setLanguage(language: AppLanguage): void {
        localStorage.setItem('app_language', language);
        document.documentElement.lang = language;
        this.languageSubject.next(language);
        void this.loadLanguage(language);
    }

    translate(key: string, params: Record<string, string | number> = {}): string {
        const language = this.languageSubject.value;
        let text = this.translations[language][key]
            ?? this.translations.pl[key]
            ?? key;

        Object.entries(params).forEach(([name, value]) => {
            text = text.replaceAll(`{{${name}}}`, String(value));
        });

        return text;
    }

    private getInitialLanguage(): AppLanguage {
        const saved = localStorage.getItem('app_language');
        if (saved === 'pl' || saved === 'en') {
            return saved;
        }

        return navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en';
    }

    private loadLanguage(language: AppLanguage): Promise<void> {
        return new Promise((resolve) => {
            this.http.get<Record<string, string>>(`/i18n/${language}.json`).subscribe({
                next: (translations) => {
                    this.translations[language] = translations;
                    document.documentElement.lang = language;
                    this.languageSubject.next(language);
                    resolve();
                },
                error: () => resolve()
            });
        });
    }
}
