import { cn } from '@/lib/utils';

/**
 * Marca del catálogo: una "N" en una pantalla carbón, con el trazo
 * diagonal en naranja (el mismo naranja de los botones y del punto "en vivo").
 * Es SVG puro para que se vea nítida en el menú, el pie, el panel y el favicon.
 */
export function LogoMark({ className, ring = false }: { className?: string; ring?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" className={cn('shrink-0', className)}>
      <rect width="40" height="40" rx="11" fill="#16191e" />
      {ring && <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="10.25" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.5" />}
      <rect x="10" y="10" width="5" height="20" rx="1.5" fill="#fff" />
      <rect x="25" y="10" width="5" height="20" rx="1.5" fill="#fff" />
      <path d="M10 11.5C10 10.67 10.67 10 11.5 10h2.6c.5 0 .96.25 1.24.66L29.6 28.2c.62.92-.04 1.8-1.1 1.8h-2.6c-.5 0-.96-.25-1.24-.66L10.4 12.6c-.26-.32-.4-.7-.4-1.1z" fill="#ff7a1a" />
      <circle cx="32.5" cy="7.5" r="2.5" fill="#ff7a1a" />
    </svg>
  );
}

/** Marca + nombre, con el rótulo "Catálogo de servicios" debajo. */
export default function Logo({
  name,
  tag,
  onDark = false,
  className,
  size = 'md',
}: {
  name: string;
  tag?: string;
  onDark?: boolean;
  className?: string;
  size?: 'md' | 'lg';
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={size === 'lg' ? 'h-11 w-11' : 'h-9 w-9'} ring={onDark} />
      <span className="flex flex-col leading-none">
        <span className={cn('font-display font-semibold tracking-tight', size === 'lg' ? 'text-lg' : 'text-[0.95rem]')}>{name}</span>
        {tag && (
          <span
            className={cn(
              'mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em]',
              onDark ? 'text-signal-soft' : 'text-signal-deep dark:text-signal-soft'
            )}
          >
            {tag}
          </span>
        )}
      </span>
    </span>
  );
}
