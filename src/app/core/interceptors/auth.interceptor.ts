// src/app/core/interceptors/auth.interceptor.ts
/** * Interceptor para agregar el token de autenticación a las solicitudes HTTP.
 * Se inyecta el AuthService para obtener el token y se clona la solicitud
 * agregando el encabezado Authorization si el token está presente.
 * Si no hay token, la solicitud se envía sin modificaciones.
 * */
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth  = inject(AuthService);
  const token = auth.getToken();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      // Sesión inválida/expirada → cerrar sesión y volver al login.
      // (403 de soloAdmin NO cierra sesión: solo el de token inválido.)
      const tokenRejected =
        err.status === 401 ||
        (err.status === 403 && /token/i.test(err.error?.mensaje ?? ''));
      const isAuthEndpoint = /\/usuarios\/(login|verificar-2fa)/.test(req.url);

      if (token && tokenRejected && !isAuthEndpoint) {
        auth.logout();
      }
      return throwError(() => err);
    })
  );
};
