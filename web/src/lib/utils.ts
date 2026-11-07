/** Une clases condicionalmente (util minimalista tipo clsx). */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

/** Formatea un tamaño en bytes a texto legible. */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

/** WhatsApp link a partir de un número. */
export function waLink(number?: string, text = 'Hola, me interesa un servicio.'): string {
  const clean = (number || '').replace(/[^0-9]/g, '');
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

/**
 * ¿La URL lleva a un perfil concreto? "https://instagram.com/" (la que trae
 * el contenido base) no: se queda en la portada de la red social.
 */
export function isProfileUrl(url?: string | null): boolean {
  try {
    const u = new URL(url || '');
    if (!/^https?:$/.test(u.protocol)) return false;
    return u.pathname.replace(/\/+$/, '') !== '' || u.search.length > 1;
  } catch {
    return false;
  }
}

/**
 * La etiqueta "Destacado" solo distingue algo si la llevan pocos: con más de
 * dos servicios destacados no se muestra (el orden destacado se mantiene).
 */
export const MAX_FEATURED_BADGES = 2;
export function showFeaturedBadges(items: { featured?: boolean }[]): boolean {
  const n = items.filter((i) => i.featured).length;
  return n > 0 && n <= MAX_FEATURED_BADGES;
}

/**
 * La home ya no tiene formulario ni preguntas frecuentes: los enlaces del
 * panel que apuntan a esas anclas llevan a la página de contacto.
 */
export function sectionLink(link: string): string {
  if (link === '#contacto') return '/contacto';
  if (link === '#faq') return '/contacto#faq';
  return link;
}
