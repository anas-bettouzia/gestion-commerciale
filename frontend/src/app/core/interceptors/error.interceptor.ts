import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { EMPTY, MonoTypeOperatorFunction, catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const notifications = inject(NotificationService);
  const auth = inject(AuthService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLoginRequest = request.url.endsWith('/auth/login');
      if (error.status === 401 && !isLoginRequest) {
        auth.logout();
        notifications.error('Votre session a expiré, veuillez vous reconnecter.');
      } else {
        notifications.error(toMessage(error));
      }
      return throwError(() => error);
    }),
  );
};

function toMessage(error: HttpErrorResponse): string {
  if (error.status === 0) {
    return "Impossible de joindre l'API. Vérifiez que le back-end est lancé.";
  }

  const body = error.error;
  // Erreurs de validation des DTOs : { errors: { Champ: ["message"] } }
  if (body?.errors) {
    return Object.values(body.errors as Record<string, string[]>).flat().join(' ');
  }
  return body?.detail ?? body?.title ?? 'Une erreur est survenue.';
}

export function ignoreHandledError<T>(): MonoTypeOperatorFunction<T> {
  return catchError(() => EMPTY);
}
