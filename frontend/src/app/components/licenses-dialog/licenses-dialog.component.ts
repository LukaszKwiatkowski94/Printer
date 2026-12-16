import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageService } from '../../services/language.service';

@Component({
    selector: 'app-licenses-dialog',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [MatDialogModule, MatButtonModule, MatTabsModule, MatIconModule, TranslatePipe],
    template: `
    <h2 mat-dialog-title>{{ 'licenses.title' | translate }}</h2>

    <mat-dialog-content>
      <mat-tab-group>
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon>description</mat-icon>
            {{ 'licenses.projectLicenseLink' | translate }}
          </ng-template>

          <pre class="license-text" [class.loading]="!projectLicense">{{ projectLicense || ('licenses.loading' | translate) }}</pre>
        </mat-tab>

        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon>list_alt</mat-icon>
            {{ 'licenses.thirdPartyLink' | translate }}
          </ng-template>

          <pre class="license-text" [class.loading]="!thirdPartyNotice">{{ thirdPartyNotice || ('licenses.loading' | translate) }}</pre>
        </mat-tab>
      </mat-tab-group>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-raised-button color="primary" mat-dialog-close>
        {{ 'common.close' | translate }}
      </button>
    </mat-dialog-actions>
  `,
    styles: [`
    mat-dialog-content { max-width: 760px; height: min(68vh, 620px); }
    .license-text { height: 100%; max-height: 500px; margin: 0; padding: 16px; overflow: auto; box-sizing: border-box; white-space: pre-wrap; overflow-wrap: anywhere; background: #f7faf9; border: 1px solid #dfe7e7; border-radius: 8px; font-family: monospace; font-size: 13px; line-height: 1.55; }
    .license-text.loading { color: #607d8b; }
    mat-tab-group { height: 100%; }
    @media (max-width: 600px) {
      mat-dialog-content { height: 72vh; }
      .license-text { max-height: calc(72vh - 120px); padding: 12px; }
    }
  `]
})
export class LicensesDialogComponent implements OnInit {
    private http = inject(HttpClient);
    private languageService = inject(LanguageService);
    private changeDetectorRef = inject(ChangeDetectorRef);

    projectLicense = '';
    thirdPartyNotice = '';

    ngOnInit(): void {
        this.http.get('/LICENSE', { responseType: 'text' }).subscribe({
            next: (text) => {
                this.projectLicense = text;
                this.changeDetectorRef.markForCheck();
            },
            error: () => {
                this.projectLicense = this.languageService.translate('licenses.loadError');
                this.changeDetectorRef.markForCheck();
            }
        });

        this.http.get('/THIRD_PARTY_NOTICES.md', { responseType: 'text' }).subscribe({
            next: (text) => {
                this.thirdPartyNotice = text;
                this.changeDetectorRef.markForCheck();
            },
            error: () => {
                this.thirdPartyNotice = this.languageService.translate('licenses.loadError');
                this.changeDetectorRef.markForCheck();
            }
        });
    }
}
