import { HttpError } from '../middleware/error';

/** Secciones del catálogo, en el orden en que se muestran en el sitio. */
export const CATALOG_SECTIONS = ['cine', 'deportes', 'musica', 'ia', 'gaming', 'software'] as const;

/**
 * Normaliza la sección de una plataforma o licencia antes de guardarla
 * (CRUD genérico): vacío = sin sección (el sitio usa la de su tipo).
 */
export function prepareCatalogItem(data: Record<string, any>): Record<string, any> {
  const out = { ...data };
  if (typeof out.durations === 'string') out.durations = cleanList(out.durations);
  if (out.maxProfiles != null && (out.maxProfiles < 0 || out.maxProfiles > 20)) {
    throw new HttpError(400, 'Los perfiles deben estar entre 0 y 20.');
  }
  if (out.section === '') out.section = null;
  if (out.section != null && !(CATALOG_SECTIONS as readonly string[]).includes(out.section)) {
    throw new HttpError(400, 'Sección del catálogo no válida.');
  }
  return out;
}

/** "1 mes,  3 meses ,," -> "1 mes, 3 meses" (vacío = null, usa las de siempre). */
export function cleanList(value: string): string | null {
  const items = value.split(',').map((v) => v.trim()).filter(Boolean);
  return items.length ? items.join(', ').slice(0, 191) : null;
}

/** Ids de plataformas de un combo: [1, '2', ' 5'] o "1,2,5" -> "1,2,5". */
export function cleanIds(value: unknown): string {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(',');
  const ids = [...new Set(raw.map((v) => parseInt(String(v), 10)).filter((n) => Number.isInteger(n) && n > 0))];
  return ids.join(',').slice(0, 191);
}

/** Valida un combo antes de guardarlo (CRUD genérico). */
export function prepareCombo(data: Record<string, any>): Record<string, any> {
  const out = prepareCatalogItem({ ...data, section: undefined });
  delete out.section;
  delete out.platforms;
  if (out.platformIds !== undefined) {
    out.platformIds = cleanIds(out.platformIds);
    if (out.platformIds.split(',').filter(Boolean).length < 2) {
      throw new HttpError(400, 'Un combo necesita al menos dos plataformas.');
    }
  }
  return out;
}
