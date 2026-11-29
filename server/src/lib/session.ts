import type { Request, Response } from 'express';

/**
 * Sesión del panel en una cookie httpOnly.
 *
 * El token ya no se guarda en localStorage: un script inyectado en la página
 * (XSS) no puede leer una cookie httpOnly, así que no puede robar la sesión.
 * - SameSite=Strict: el navegador no la envía desde otros sitios (CSRF).
 * - Además, las peticiones que cambian datos con la cookie deben llevar la
 *   cabecera `X-Requested-With: nq-admin` (ver requireAuth): un formulario de
 *   otro sitio no puede añadirla, y un fetch de otro origen necesita CORS.
 * - Path=/api: solo viaja con las peticiones a la API.
 * Las peticiones con `Authorization: Bearer` (scripts, pruebas) siguen funcionando.
 */
export const SESSION_COOKIE = 'nq_session';
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_VALUE = 'nq-admin';

/** "7d", "12h", "30m", "45s" o segundos → milisegundos (por defecto 7 días). */
export function durationMs(value: string | number | undefined): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value * 1000;
  const m = /^\s*(\d+)\s*([smhd]?)\s*$/i.exec(String(value ?? ''));
  if (!m) return 7 * 24 * 3600 * 1000;
  const n = Number(m[1]);
  const unit = { '': 1, s: 1, m: 60, h: 3600, d: 86400 }[m[2].toLowerCase() as '' | 's' | 'm' | 'h' | 'd'];
  return n * unit * 1000;
}

/** Valor de una cookie de la petición (sin dependencias extra). */
export function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Solo marca la cookie como Secure si la conexión es HTTPS (en local se trabaja con http). */
function isHttps(req: Request): boolean {
  return req.secure || String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https';
}

export function setSessionCookie(req: Request, res: Response, token: string, expiresIn: string | number) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isHttps(req),
    path: '/api',
    maxAge: durationMs(expiresIn),
  });
}

export function clearSessionCookie(req: Request, res: Response) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: 'strict', secure: isHttps(req), path: '/api' });
}
