/**
 * Las baldosas de marca (/brands/tiles/<clave>.webp, 640×360) tienen una copia
 * de 320×180 en /brands/tiles/320/. Con `srcset` el navegador elige la que
 * necesita según el ancho real en pantalla, y el móvil descarga menos.
 * Para cualquier otra imagen (subidas, URLs externas) no añade nada.
 */
const TILE = /^\/brands\/tiles\/([^/?#]+\.webp)$/;

export function tileSrcSet(src: string | null | undefined, sizes: string): { srcSet?: string; sizes?: string } {
  const m = src ? TILE.exec(src) : null;
  if (!m) return {};
  return { srcSet: `/brands/tiles/320/${m[1]} 320w, ${src} 640w`, sizes };
}
