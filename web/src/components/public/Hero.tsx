'use client';

import { ShieldCheck, Zap, BadgeCheck, MessageCircle } from 'lucide-react';
import { HeroSlide } from '@/lib/types';
import { useI18n } from '@/i18n/client';
import { sectionLink } from '@/lib/utils';

/** Una app de la pantalla del inicio: abre WhatsApp con el pedido ya escrito. */
export type HeroTile = { name: string; image: string; href: string; label: string };

/**
 * Inicio: a la izquierda el mensaje; a la derecha una "pantalla de televisor"
 * con las apps que activo. El marco naranja de selección va recorriendo las
 * baldosas (único movimiento automático de la página).
 */
export default function Hero({ slides, tagline, tiles = [] }: { slides: HeroSlide[]; tagline?: string; tiles?: HeroTile[] }) {
  const { t, href } = useI18n();
  const slide = slides[0];
  if (!slide) return null;
  const shown = tiles.slice(0, 9);

  return (
    <section id="top" className="relative isolate overflow-hidden pb-16 pt-28 sm:pb-24 sm:pt-36">
      {/* Luz de fondo: azul acero arriba a la derecha y naranja abajo a la izquierda. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_55%_at_85%_30%,rgba(58,106,165,0.16),transparent_70%),radial-gradient(35%_45%_at_5%_90%,rgba(255,122,26,0.10),transparent_70%)]"
      />
      <div className="container-x grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="max-w-xl">
          <span className="eyebrow animate-fade-in-up">{tagline || t.hero.badge}</span>

          <h1 className="animate-rise mt-5 text-[2.05rem] font-semibold leading-[1.1] sm:text-[2.6rem] lg:text-[2.85rem]">
            {slide.title}
            {slide.highlight ? ` ${slide.highlight}` : ''}
          </h1>

          {slide.subtitle && (
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600 dark:text-slate-300">{slide.subtitle}</p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={href(sectionLink(slide.ctaLink || '#contacto'))} className="btn-primary">
              {slide.ctaText || t.common.contact}
            </a>
            <a href={href('/servicios')} className="btn-ghost">
              {t.common.seeServices}
            </a>
          </div>

          <ul className="mt-9 grid gap-2.5 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-3 sm:gap-4">
            {[ShieldCheck, Zap, BadgeCheck].map((Icon, i) => (
              <li key={i} className="flex items-center gap-2">
                <Icon size={17} className="shrink-0 text-brand-600 dark:text-brand-300" /> {t.hero.trust[i]}
              </li>
            ))}
          </ul>
        </div>

        {shown.length > 0 && (
          <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
            {/* Pantalla */}
            <div className="bg-scan rounded-[1.75rem] bg-ink p-3 shadow-screen ring-1 ring-ink/80 sm:p-5 dark:ring-white/10">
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
                      <img src={tile.image} alt="" width={640} height={360} decoding="async" />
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
            <div aria-hidden className="mx-auto h-3 w-1/3 rounded-b-xl bg-ink/85 dark:bg-white/10" />
          </div>
        )}
      </div>
    </section>
  );
}
