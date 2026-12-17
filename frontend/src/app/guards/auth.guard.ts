import { Injectable, inject } from '@angular/core';
import { Router, CanActivateFn, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { catchError, map, of, timeout } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({
    providedIn: 'root'
})
export class AuthGuard {
    constructor(
        private authService: AuthService,
        private router: Router
    ) { }

    canActivate() {
        if (!this.authService.isAuthenticated()) {
            this.router.navigate(['/login']);
            return of(false);
        }

        return this.authService.me().pipe(
            timeout(10000),
            map((response) => {
                if (!response.user.is_active) {
                    this.router.navigate(['/login']);
                    return false;
                }
                return true;
            }),
            catchError(() => {
                this.authService.logout().subscribe();
                this.router.navigate(['/login']);
                return of(false);
            })
        );
    }
}

/**
 * Functional guard for route protection
 */
export const authGuard: CanActivateFn = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        router.navigate(['/login']);
        return false;
    }

    return authService.me().pipe(
        map((response) => {
            if (!response.user.is_active) {
                router.navigate(['/login']);
                return false;
            }
            return true;
        }),
        catchError(() => {
            authService.logout().subscribe();
            router.navigate(['/login']);
            return of(false);
        })
    );
};

export const adminGuard: CanActivateFn = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const currentUser = authService.getCurrentUser();

    if (currentUser) {
        if (!currentUser.is_active || !currentUser.is_admin) {
            router.navigate(['/dashboard']);
            return false;
        }
        return true;
    }

    return authService.me().pipe(
        timeout(10000),
        map((response) => {
            if (!response.user.is_active || !response.user.is_admin) {
                router.navigate(['/dashboard']);
                return false;
            }
            return true;
        }),
        catchError(() => {
            router.navigate(['/login']);
            return of(false);
        })
    );
};
