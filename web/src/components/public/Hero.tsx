'use client';

import { MessageCircle } from 'lucide-react';
import { HeroSlide } from '@/lib/types';
import { useI18n } from '@/i18n/client';
import { sectionLink } from '@/lib/utils';
import { tileSrcSet } from '@/lib/tileImage';

/** Una app de la pantalla del inicio: abre WhatsApp con el pedido ya escrito. */
export type HeroTile = { name: string; image: string; href: string; label: string };
/** Cifra destacada bajo los botones (se edita en Configuración general). */
export type HeroStat = { value: string; label: string };

/**
 * Inicio: a la izquierda el mensaje; a la derecha una "pantalla de televisor"
 * con las apps que activo. El marco naranja de selección va recorriendo las
 * baldosas (único movimiento automático de la página).
 */
export default function Hero({
  slides,
  tagline,
  tiles = [],
  stats = [],
}: {
  slides: HeroSlide[];
  tagline?: string;
  tiles?: HeroTile[];
  stats?: HeroStat[];
}) {
  const { t, href } = useI18n();
  const slide = slides[0];
  if (!slide) return null;
  const shown = tiles.slice(0, 9);

  return (
    <section id="top" className="bg-scan relative isolate overflow-hidden bg-ink pb-14 pt-28 text-white sm:pb-20 sm:pt-36">
      {/* Luz de fondo: azul acero arriba a la derecha y naranja abajo a la izquierda. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_55%_at_85%_30%,rgba(58,106,165,0.35),transparent_70%),radial-gradient(35%_45%_at_5%_90%,rgba(255,122,26,0.14),transparent_70%)]"
      />
      <div className="container-x grid min-w-0 grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="min-w-0 max-w-xl">
          <span className="eyebrow animate-fade-in-up text-steel dark:text-steel">{tagline || t.hero.badge}</span>

          <h1 className="animate-rise mt-5 text-[2.2rem] font-semibold leading-[1.06] text-white sm:text-[2.9rem] lg:text-[3.3rem]">
            {slide.title}
            {slide.highlight ? ` ${slide.highlight}` : ''}
          </h1>

          {slide.subtitle && (
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-300">{slide.subtitle}</p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={href(sectionLink(slide.ctaLink || '#contacto'))} className="btn-primary">
              {slide.ctaText || t.common.contact}
            </a>
            <a href={href('/servicios')} className="btn-ghost border-white/25 text-white hover:border-white/70 hover:bg-white/5">
              {t.common.seeServices}
            </a>
          </div>

          {stats.length > 0 && (
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {stats.map((st) => (
                <div key={st.label} className="flex flex-col">
                  <dt className="order-2 mt-1 text-xs text-slate-400 sm:text-sm">{st.label}</dt>
                  <dd className="font-display text-xl font-semibold text-white sm:text-2xl">{st.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* En el móvil, las apps se ven enseguida: una fila que se desliza. */}
          {shown.length > 0 && (
            <ul className="-mx-5 mt-9 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:hidden" aria-label={t.hero.screenTitle}>
              {shown.map((tile, i) => (
                <li key={tile.name} className="w-40 shrink-0 snap-start">
                  <a href={tile.href} target="_blank" rel="noopener noreferrer" aria-label={tile.label} className="tile ring-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tile.image} {...tileSrcSet(tile.image, '160px')} alt="" width={640} height={360} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {shown.length > 0 && (
          <div className="relative mx-auto hidden w-full max-w-[34rem] md:block lg:max-w-none">
            {/* Pantalla */}
            <div className="rounded-[1.75rem] bg-ink-soft p-3 shadow-screen ring-1 ring-white/10 sm:p-5">
              <div className="flex items-center justify-between px-1 pb-3 text-xs text-slate-300 sm:pb-4 sm:text-sm">
                <span className="font-display font-medium text-white">{t.hero.screenTitle}</span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle size={14} className="text-signal" /> {t.hero.screenHint}
                </span>
              </div>
              <ul className="grid grid-cols-3 gap-2 sm:gap-3">
                {shown.map((tile, i) => (
                  <li key={tile.name}>
                    <a
                      href={tile.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={tile.label}
                      className="tile ring-white/10"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={tile.image} {...tileSrcSet(tile.image, '(min-width: 1024px) 190px, 170px')} alt="" width={640} height={360} loading="lazy" decoding="async" />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 animate-focus rounded-xl opacity-0 ring-[3px] ring-inset ring-signal"
                        style={{ animationDelay: `${i * 2}s` }}
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            {/* Pie del televisor */}
            <div aria-hidden className="mx-auto h-3 w-1/3 rounded-b-xl bg-white/10" />
          </div>
        )}
      </div>
    </section>
  );
}
