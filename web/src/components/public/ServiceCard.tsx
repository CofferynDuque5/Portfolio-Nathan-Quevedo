'use client';

import { MessageCircle } from 'lucide-react';
import { Service } from '@/lib/types';
import { Icon } from '@/lib/icon';
import Reveal from '@/components/Reveal';
import { waLink } from '@/lib/utils';
import { useI18n } from '@/i18n/client';

/** Tarjeta de servicio con imagen, precio y botón de WhatsApp. */
export default function ServiceCard({
  s,
  i,
  whatsapp,
  showFeatured = false,
}: {
  s: Service;
  i: number;
  whatsapp?: string;
  /** La etiqueta "Destacado" solo se ve si la llevan pocos servicios (ver showFeaturedBadges). */
  showFeatured?: boolean;
}) {
  const { t } = useI18n();
  return (
    // La aparición va en un envoltorio para no chocar con la animación al pasar el ratón.
    <Reveal delay={(i % 3) * 0.08} className="h-full">
    <article
      className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-slate-200 bg-white transition-colors hover:border-ink/40 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/30"
    >
      {/* Imagen / cabecera visual */}
      {/* Más baja en el móvil: la imagen es decorativa y la tarjeta se recorre antes. */}
      <div className="relative aspect-[2/1] overflow-hidden sm:aspect-[16/10]">
        {s.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={s.image}
            alt={s.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          // Placeholder premium con degradado + icono cuando no hay imagen
          <div className="bg-scan relative flex h-full w-full items-center justify-center bg-ink">
            <Icon name={s.icon} size={56} className="relative text-signal" strokeWidth={1.4} />
          </div>
        )}

        {showFeatured && s.featured && (
          <span className="absolute right-4 top-4 rounded-lg bg-signal px-3 py-1 text-xs font-semibold text-ink">
            {t.common.featured}
          </span>
        )}
      </div>

      {/* Contenido */}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold leading-snug sm:text-[1.05rem]">{s.title}</h3>
          {s.price && (
            <span className="shrink-0 rounded-lg bg-brand-500/10 px-2.5 py-1 text-sm font-bold text-brand-700 dark:text-brand-300">
              {s.price}
            </span>
          )}
        </div>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {s.shortDesc || s.description}
        </p>

        <a
          href={waLink(whatsapp, t.whatsapp.service(s.title))}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost mt-6 w-full"
        >
          <MessageCircle size={16} /> {s.ctaText || t.common.requestWhatsapp}
        </a>
      </div>
    </article>
    </Reveal>
  );
}
