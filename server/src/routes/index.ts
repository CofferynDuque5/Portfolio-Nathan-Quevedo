import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import * as auth from '../controllers/auth.controller';
import * as crud from '../controllers/crud.controller';
import * as upload from '../controllers/upload.controller';
import * as pub from '../controllers/public.controller';
import { getStats } from '../controllers/stats.controller';
import * as projects from '../controllers/projects.controller';
import * as posts from '../controllers/posts.controller';
import * as analytics from '../controllers/analytics.controller';
import * as translations from '../controllers/translations.controller';
import { mailStatus, sendTestEmail } from '../lib/mailer';
import { HttpError } from '../middleware/error';

const router = Router();

// -------------------- Autenticación --------------------
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Intenta de nuevo más tarde.' },
});

router.post('/auth/login', loginLimiter, auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth, auth.me);
router.post('/auth/change-password', requireAuth, auth.changePassword);

// -------------------- Público (sitio) --------------------
router.get('/public/content', pub.getSiteContent);
router.get('/public/seo/:page', pub.getSeo);
// Formulario de contacto: pocos envíos por visitante para frenar el spam.
const contactLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Has enviado varios mensajes seguidos. Espera unos minutos o escríbenos por WhatsApp.' },
});
router.post('/public/contact', contactLimiter, pub.submitContact);
// Métricas: límite propio para que un abuso no llene la base de datos.
const trackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas peticiones.' },
});
router.post('/public/track', trackLimiter, analytics.track);
router.get('/public/projects', projects.listPublished);
router.get('/public/projects/:slug', projects.getPublishedBySlug);
router.get('/public/posts', posts.listPublished);
router.get('/public/posts/:slug', posts.getPublishedBySlug);
router.get('/public/catalog/:slug', pub.getCatalogItem);
router.get('/public/combos/:slug', pub.getCombo);
router.get('/public/:resource', pub.getPublicResource);

// -------------------- Subida de archivos --------------------
const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml',
]);

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    // El tipo y la extensión deben ser de imagen y coincidir entre sí: así no se
    // puede subir, p. ej., una página .html declarada como image/svg+xml.
    if (ALLOWED_MIME.has(file.mimetype) && upload.isAllowedImageName(file.originalname, file.mimetype)) cb(null, true);
    else cb(new HttpError(400, 'Formato de archivo no permitido. Solo se aceptan imágenes.'));
  },
});

router.post('/admin/upload', requireAuth, memoryUpload.array('files', 20), upload.uploadFiles);
router.delete('/admin/media/:id', requireAuth, upload.deleteMedia);

// -------------------- CRUD genérico (panel admin) --------------------
// Todas las rutas requieren autenticación. Las de usuarios requieren rol ADMIN.
router.use('/admin', requireAuth);

// Estadísticas del dashboard (antes del CRUD genérico para no chocar con :resource).
router.get('/admin/stats', getStats);
router.get('/admin/analytics', analytics.summary);
router.patch('/admin/projects/:id/publish', projects.setPublished);
router.patch('/admin/posts/:id/publish', posts.setPublished);
router.get('/admin/translations/:resource/:id', translations.get);
router.put('/admin/translations/:resource/:id', translations.save);

// Avisos por correo de mensajes nuevos: estado y correo de prueba.
router.get('/admin/notifications', (_req, res) => {
  res.json(mailStatus());
});
const testMailLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Has enviado varias pruebas seguidas. Espera unos minutos.' },
});
router.post('/admin/notifications/test', requireRole('ADMIN'), testMailLimiter, async (_req, res, next) => {
  try {
    const result = await sendTestEmail();
    res.status(result.ok ? 200 : 502).json(result);
  } catch (err) {
    next(err);
  }
});

// El refuerzo de permisos para usuarios debe registrarse ANTES del CRUD genérico.
router.use('/admin/users', requireRole('ADMIN'));

router.get('/admin/:resource', crud.list);
router.get('/admin/:resource/:id', crud.getOne);
router.post('/admin/:resource', crud.create);
router.put('/admin/:resource/:id', crud.update);
router.patch('/admin/:resource/:id/toggle', crud.toggle);
router.patch('/admin/:resource/:id/feature', crud.feature);
router.delete('/admin/:resource/:id', crud.remove);

export default router;
