import { Request, Response, NextFunction } from 'express';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Recurso no encontrado.' });
}

/* eslint-disable @typescript-eslint/no-unused-vars */
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  // Errores conocidos de Prisma (registro no encontrado, único duplicado, etc.)
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Registro no encontrado.' });
  }
  if (err?.code === 'P2002') {
    const field = err?.meta?.target ?? 'campo';
    return res.status(409).json({ error: `Ya existe un registro con ese ${field}.` });
  }
  // Errores de subida (Multer): tamaño excedido, tipo no permitido, etc.
  if (err?.name === 'MulterError' || /archivo no permitido|Solo se aceptan/i.test(err?.message ?? '')) {
    const msg = err?.code === 'LIMIT_FILE_SIZE' ? 'El archivo supera el tamaño máximo permitido.' : err.message;
    return res.status(400).json({ error: msg });
  }
  // Campos que no existen o con un tipo incorrecto (sin mostrar el detalle de Prisma).
  if (err?.name === 'PrismaClientValidationError') {
    return res.status(400).json({ error: 'Datos inválidos: revisa los campos enviados.' });
  }
  // JSON mal formado o cuerpo demasiado grande (body-parser).
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La petición es demasiado grande.' });
  }
  // Base de datos caída o saturada: 503 (temporal) con un mensaje claro.
  if (['P1001', 'P1002', 'P1017', 'P2024'].includes(err?.code) || err?.name === 'PrismaClientInitializationError') {
    console.error('[db]', err?.code ?? err?.name, err?.message?.split('\n')[0]);
    res.setHeader('Retry-After', '30');
    return res.status(503).json({ error: 'El servicio no está disponible en este momento. Intenta de nuevo en unos minutos.' });
  }
  const status = err instanceof HttpError ? err.status : 500;
  // Los errores inesperados no muestran detalles internos (base de datos, rutas...).
  const message = status >= 500 ? 'Error interno del servidor.' : err?.message ?? 'Solicitud inválida.';
  if (status >= 500) {
    console.error('[error]', err);
  }
  res.status(status).json({ error: message });
}
