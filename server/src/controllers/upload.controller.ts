import { Response } from 'express';
import path from 'path';
import fs from 'fs/promises';
import sharp from 'sharp';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { HttpError } from '../middleware/error';

/**
 * Raíz absoluta donde se guardan los archivos subidos (web/public/uploads).
 * Se resuelve a partir de la ubicación del propio archivo (__dirname), de modo
 * que funciona igual ejecutando desde /server (dos procesos) o desde la raíz
 * del proyecto (un solo proceso). Un UPLOAD_DIR absoluto en el .env tiene
 * prioridad si se define.
 */
const DEFAULT_UPLOAD_ROOT = path.resolve(__dirname, '../../../web/public/uploads');
export const UPLOAD_ROOT =
  env.uploadDir && path.isAbsolute(env.uploadDir) ? env.uploadDir : DEFAULT_UPLOAD_ROOT;

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);

/** Extensiones aceptadas para cada tipo de imagen. */
const EXTS_BY_MIME: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/avif': ['.avif'],
  'image/gif': ['.gif'],
  'image/svg+xml': ['.svg'],
};

/**
 * true si el nombre del archivo tiene una extensión de imagen que corresponde
 * a su tipo. Evita guardar con extensión .html (u otra) un archivo que se
 * declaró como imagen, que luego se serviría como página en el mismo dominio.
 */
export function isAllowedImageName(originalName: string, mimeType: string): boolean {
  const ext = path.extname(originalName || '').toLowerCase();
  return (EXTS_BY_MIME[mimeType] ?? []).includes(ext);
}

/**
 * Cabeceras para los archivos subidos: aunque un SVG traiga código, el
 * navegador no lo ejecuta si alguien lo abre directamente (CSP "sandbox").
 */
export const UPLOAD_SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
  'X-Content-Type-Options': 'nosniff',
};

function safeFolder(folder?: string) {
  const clean = (folder ?? 'general').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return clean || 'general';
}

/**
 * POST /api/admin/upload
 * Recibe uno o varios archivos (campo "files"), los optimiza con sharp,
 * los guarda en /public/uploads/<carpeta>/ y registra cada uno en la BD.
 */
export const uploadFiles = asyncHandler(async (req: AuthRequest, res: Response) => {
  const files = (req.files as Express.Multer.File[]) ?? [];
  if (!files.length) throw new HttpError(400, 'No se recibió ningún archivo.');

  const folder = safeFolder(req.body.folder);
  const destDir = path.join(UPLOAD_ROOT, folder);
  await fs.mkdir(destDir, { recursive: true });

  const results = [];
  for (const file of files) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!isAllowedImageName(file.originalname, file.mimetype)) {
      throw new HttpError(400, 'Formato de archivo no permitido. Solo se aceptan imágenes.');
    }
    const base = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    let filename: string;
    let width: number | null = null;
    let height: number | null = null;
    let size = file.size;

    if (IMAGE_EXTS.has(ext) && ext !== '.gif') {
      // Optimización: redimensiona a un máximo y convierte a webp con calidad 82.
      filename = `${base}.webp`;
      const outputPath = path.join(destDir, filename);
      let metadata: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>;
      let optimized: Buffer;
      try {
        const image = sharp(file.buffer).rotate();
        metadata = await image.metadata();
        optimized = await image
          .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
      } catch {
        // El contenido no es una imagen válida aunque la extensión lo diga.
        throw new HttpError(400, `"${file.originalname}" no es una imagen válida.`);
      }
      await fs.writeFile(outputPath, optimized);
      width = metadata.width ?? null;
      height = metadata.height ?? null;
      size = optimized.length;
    } else {
      // Otros archivos (gif, svg, etc.) se guardan tal cual.
      filename = `${base}${ext}`;
      await fs.writeFile(path.join(destDir, filename), file.buffer);
    }

    const url = `/uploads/${folder}/${filename}`;
    const record = await prisma.mediaFile.create({
      data: {
        filename,
        originalName: file.originalname,
        url,
        path: `${folder}/${filename}`,
        mimeType: file.mimetype,
        size,
        width,
        height,
        folder,
      },
    });
    results.push(record);
  }

  res.status(201).json({ data: results });
});

/** DELETE /api/admin/media/:id — elimina el archivo físico y su registro. */
export const deleteMedia = asyncHandler(async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const record = await prisma.mediaFile.findUnique({ where: { id } });
  if (!record) throw new HttpError(404, 'Archivo no encontrado.');

  const absolute = path.join(UPLOAD_ROOT, record.path);
  await fs.unlink(absolute).catch(() => undefined); // no fallar si ya no existe
  await prisma.mediaFile.delete({ where: { id } });

  res.json({ success: true });
});
