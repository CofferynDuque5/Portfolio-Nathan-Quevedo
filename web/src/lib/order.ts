/**
 * Pedidos del catálogo por WhatsApp: opciones de cada app (duración y
 * perfiles) y el mensaje que se arma con lo que elige el visitante.
 * Sin dependencias de React ni de Next para poder probarlo aparte.
 */

/** Secciones donde se eligen perfiles si la app no dice otra cosa. */
const PROFILE_SECTIONS = ['cine', 'deportes'];
/** Perfiles que se pueden elegir por defecto en esas secciones. */
export const DEFAULT_MAX_PROFILES = 5;

/** "1 mes, 3 meses" -> ['1 mes', '3 meses']. */
export function parseList(value?: string | null): string[] {
  return (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Duraciones a elegir: las de la app o, si no tiene, las de siempre. */
export function durationsFor(item: { durations?: string | null }, fallback: string): string[] {
  const own = parseList(item.durations);
  return own.length ? own : parseList(fallback);
}

/** Perfiles máximos (0 = no se eligen perfiles). */
export function maxProfilesFor(item: { maxProfiles?: number | null; section?: string | null }, isCombo = false): number {
  if (item.maxProfiles != null) return Math.max(0, Math.min(20, item.maxProfiles));
  return isCombo || PROFILE_SECTIONS.includes(item.section ?? 'cine') ? DEFAULT_MAX_PROFILES : 0;
}

export interface OrderLabels {
  duration: string;
  profiles: string;
  includes: string;
  note: string;
  link: string;
}

/**
 * Mensaje de pedido. `intro` ya dice que viene del catálogo, por ejemplo:
 *   Hola, vengo del catálogo de servicios. Quiero pedir Netflix.
 *   • Duración: 3 meses
 *   • Perfiles: 2 perfiles
 *   Ficha: https://catalogo.nvcorx.com/catalogo/netflix
 */
export function buildOrderMessage({
  intro,
  labels,
  duration,
  profiles,
  includes,
  note,
  url,
}: {
  intro: string;
  labels: OrderLabels;
  duration?: string | null;
  profiles?: string | null;
  includes?: string[];
  note?: string | null;
  url?: string | null;
}): string {
  const lines = [intro];
  if (includes?.length) lines.push(`• ${labels.includes}: ${includes.join(', ')}`);
  if (duration) lines.push(`• ${labels.duration}: ${duration}`);
  if (profiles) lines.push(`• ${labels.profiles}: ${profiles}`);
  const clean = (note ?? '').trim().slice(0, 300);
  if (clean) lines.push(`• ${labels.note}: ${clean}`);
  if (url) lines.push(`${labels.link}: ${url}`);
  return lines.join('\n');
}

/** Coincidencia de búsqueda sin tildes ni mayúsculas ("musica" encuentra "Música"). */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesSearch(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = normalizeSearch(query);
  if (!q) return true;
  const hay = normalizeSearch(fields.filter(Boolean).join(' '));
  return q.split(' ').every((word) => hay.includes(word));
}
