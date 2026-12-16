import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
    it('navigates to login immediately when logout is requested', () => {
        const router = { navigate: vi.fn().mockResolvedValue(true) };
        const authService = {
            logout: vi.fn().mockReturnValue(of({ message: 'logged out' })),
            checkAuth: vi.fn(),
            user$: of(null)
        };

        TestBed.configureTestingModule({
            imports: [DashboardComponent],
            providers: [
                { provide: Router, useValue: router },
                { provide: ActivatedRoute, useValue: {} },
                { provide: AuthService, useValue: authService },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                { provide: MatDialog, useValue: { open: vi.fn() } }
            ]
        });

        const fixture = TestBed.createComponent(DashboardComponent);
        fixture.componentInstance.onLogout();

        expect(authService.logout).toHaveBeenCalled();
        expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
});
