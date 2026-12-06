import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

// Adds the X-API-Key header to every request that goes to our API,
// so no service or component has to remember it.
export const apiKeyInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { 'X-API-Key': environment.apiKey } }));
};
