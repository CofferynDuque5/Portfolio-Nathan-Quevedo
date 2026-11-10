'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/client';
import { LOCALES, LOCALE_META, switchLocalePath } from '@/i18n/config';

export default function Navbar({
  siteName,
  hasProjects = false,
  hasPosts = false,
}: {
  siteName: string;
  /** Proyectos y Blog solo aparecen en el menú cuando tienen contenido publicado. */
  hasProjects?: boolean;
  hasPosts?: boolean;
}) {
  const { t, locale, href } = useI18n();
  const links = [
    { href: href('/servicios'), label: t.nav.services },
    { href: href('/servicios#plataformas'), label: t.nav.streaming },
    hasProjects && { href: href('/proyectos'), label: t.nav.projects },
    hasPosts && { href: href('/blog'), label: t.nav.blog },
    { href: href('/sobre-mi'), label: t.nav.about },
    { href: href('/contacto#faq'), label: t.nav.faq },
  ].filter((l): l is { href: string; label: string } => Boolean(l));
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Enlace de la página actual (los que llevan #ancla no se marcan).
  const isCurrent = (href: string) =>
    !href.includes('#') && (pathname === href || pathname?.startsWith(`${href}/`));

  // En la portada la cabecera empieza sobre el bloque oscuro: texto claro hasta que se hace scroll.
  const home = href('/');
  const onDark = !scrolled && !open && (pathname === home || pathname === `${home}/`);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all',
        scrolled ? 'glass border-b border-slate-200/60 dark:border-white/10' : 'bg-transparent'
      )}
    >
      {/* Primer elemento al pulsar Tab: salta el menú y va al contenido. */}
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-signal focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
      >
        {t.nav.skipToContent}
      </a>
      <nav className="container-x flex h-16 items-center justify-between">
        <a
          href={href('/')}
          className={cn('flex items-center gap-2.5 font-display text-[0.95rem] font-semibold tracking-tight', onDark && 'text-white')}
        >
          {/* Marca: una pantalla pequeña con la inicial. */}
          <span aria-hidden className={cn(
              'grid h-7 w-10 place-items-center rounded-md bg-ink text-xs font-bold text-signal ring-2',
              onDark ? 'ring-white/25' : 'ring-ink/10 dark:ring-white/20'
            )}>
            {siteName.charAt(0)}
          </span>
          {siteName}
        </a>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              aria-current={isCurrent(l.href) ? 'page' : undefined}
              className={cn(
                'rounded-lg px-3.5 py-2 text-sm font-medium transition aria-[current=page]:shadow-[inset_0_-2px_0_#ff7a1a]',
                onDark
                  ? 'text-slate-200 hover:bg-white/10 hover:text-white aria-[current=page]:bg-white/10 aria-[current=page]:text-white'
                  : 'text-slate-600 hover:bg-white hover:text-ink aria-[current=page]:bg-white aria-[current=page]:text-ink dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white dark:aria-[current=page]:bg-white/10 dark:aria-[current=page]:text-white'
              )}
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Selector de idioma: la misma página en el otro idioma. */}
          <nav aria-label={t.nav.language} className="flex items-center">
            {LOCALES.filter((l) => l !== locale).map((l) => (
              <a
                key={l}
                href={switchLocalePath(pathname || '/', l)}
                hrefLang={l}
                lang={l}
                title={LOCALE_META[l].name}
                aria-label={LOCALE_META[l].name}
                className={cn(
                  'grid h-10 min-w-10 place-items-center rounded-lg border px-3 text-xs font-semibold tracking-wide transition',
                  onDark
                    ? 'border-white/20 text-slate-200 hover:border-white/50 hover:text-white'
                    : 'border-slate-200 text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/30 dark:hover:text-white'
                )}
              >
                {LOCALE_META[l].short}
              </a>
            ))}
          </nav>
          <ThemeToggle onDark={onDark} />
          <a href={href('/contacto')} className="btn-primary hidden sm:inline-flex">
            {t.nav.contact}
          </a>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={t.nav.menu}
            aria-expanded={open}
            aria-controls="menu-movil"
            className={cn(
              'grid h-10 w-10 place-items-center rounded-lg border lg:hidden',
              onDark ? 'border-white/20 text-white' : 'border-slate-200 dark:border-white/10'
            )}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {open && (
        // Fondo sólido: el texto de la página no debe verse detrás de las opciones.
        <div id="menu-movil" className="border-t border-slate-200 bg-paper shadow-lg lg:hidden dark:border-white/10 dark:bg-ink-deep">
          <div className="container-x flex flex-col py-3">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                aria-current={isCurrent(l.href) ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-3 text-sm font-medium text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-white/10"
              >
                {l.label}
              </a>
            ))}
            <a href={href('/contacto')} onClick={() => setOpen(false)} className="btn-primary mt-2">
              {t.nav.contact}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
