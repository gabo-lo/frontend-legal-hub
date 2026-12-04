import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { API_URL } from '@core/api/api.config';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const isApiRequest = req.url.startsWith(API_URL);
  const isLoginRequest = req.url.includes('/auth/login');

  const authReq =
    token && isApiRequest && !isLoginRequest
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        isApiRequest &&
        error instanceof HttpErrorResponse &&
        (error.status === 401 || error.status === 403)
      ) {
        auth.logout();
        if (!isLoginRequest) {
          void router.navigate(['/admin/login']);
        }
      }
      return throwError(() => error);
    }),
  );
};
