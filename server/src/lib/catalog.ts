import { HttpError } from '../middleware/error';

/** Secciones del catálogo, en el orden en que se muestran en el sitio. */
export const CATALOG_SECTIONS = ['cine', 'deportes', 'musica', 'ia', 'gaming', 'software'] as const;

/**
 * Normaliza la sección de una plataforma o licencia antes de guardarla
 * (CRUD genérico): vacío = sin sección (el sitio usa la de su tipo).
 */
export function prepareCatalogItem(data: Record<string, any>): Record<string, any> {
  const out = { ...data };
  if (out.section === '') out.section = null;
  if (out.section != null && !(CATALOG_SECTIONS as readonly string[]).includes(out.section)) {
    throw new HttpError(400, 'Sección del catálogo no válida.');
  }
  return out;
}
