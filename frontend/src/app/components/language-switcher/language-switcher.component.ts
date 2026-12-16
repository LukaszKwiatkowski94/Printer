import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { LanguageService } from '../../services/language.service';

@Component({
    selector: 'app-language-switcher',
    standalone: true,
    imports: [AsyncPipe, MatButtonModule, MatMenuModule, MatIconModule],
    template: `
    <button mat-button [matMenuTriggerFor]="languageMenu" class="language-switcher"
      [attr.aria-label]="(languageService.language$ | async) === 'pl' ? 'Język: polski' : 'Language: English'">
      {{ (languageService.language$ | async)?.toUpperCase() }}
      <mat-icon>expand_more</mat-icon>
    </button>
    <mat-menu #languageMenu="matMenu">
      <button mat-menu-item (click)="languageService.setLanguage('pl')">
        <mat-icon>{{ (languageService.language$ | async) === 'pl' ? 'check' : '' }}</mat-icon>
        <span>Polski</span>
      </button>
      <button mat-menu-item (click)="languageService.setLanguage('en')">
        <mat-icon>{{ (languageService.language$ | async) === 'en' ? 'check' : '' }}</mat-icon>
        <span>English</span>
      </button>
    </mat-menu>
  `,
    styles: [`
    .language-switcher { min-width: 72px; padding-inline: 8px; }
  `]
})
export class LanguageSwitcherComponent {
    readonly languageService = inject(LanguageService);
}
