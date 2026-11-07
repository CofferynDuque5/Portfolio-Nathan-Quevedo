import Link from 'next/link';
import { ArrowRight, KeyRound, Check } from 'lucide-react';
import Reveal from '@/components/Reveal';
import { License } from '@/lib/types';
import { waLink } from '@/lib/utils';
import { getI18n } from '@/i18n';

/** Tarjetas de licencias (en la home y, en /servicios, dentro de su categoría). */
export async function LicenseGrid({
  licenses,
  whatsapp,
  className = 'grid gap-4 sm:grid-cols-2',
}: {
  licenses: License[];
  whatsapp?: string;
  className?: string;
}) {
  const { t } = await getI18n();
  return (
    <div className={className}>
      {licenses.map((l, i) => (
        <Reveal key={l.id} delay={(i % 3) * 0.06}>
          <div className="card flex h-full flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {l.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={l.image}
                    alt={l.name}
                    loading="lazy"
                    decoding="async"
                    className="h-11 w-11 shrink-0 rounded-2xl object-contain"
                  />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-300">
                    <KeyRound size={20} />
                  </span>
                )}
                <div>
                  <h3 className="font-semibold leading-tight">{l.name}</h3>
                  {l.type && <span className="text-xs text-slate-500">{l.type}</span>}
                </div>
              </div>
              {l.price && <span className="text-sm font-bold text-brand-600 dark:text-brand-300">{l.price}</span>}
            </div>
            {l.description && (
              <p className="mt-3 flex-1 text-sm text-slate-600 dark:text-slate-400">{l.description}</p>
            )}
            <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
              <Check size={16} className="text-green-500" /> {t.licenses.guarantee}
            </div>
            <a
              href={waLink(whatsapp, t.whatsapp.license(l.name))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost mt-4 w-full"
            >
              {t.common.request}
            </a>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

/**
 * Licencias originales. En la home se pasa `limit` para mostrar solo las
 * primeras (orden del panel) con un enlace a la lista completa en /servicios.
 */
export default async function Licenses({
  licenses,
  whatsapp,
  limit,
}: {
  licenses: License[];
  whatsapp?: string;
  limit?: number;
}) {
  if (!licenses.length) return null;
  const { t, href } = await getI18n();
  const shown = limit ? licenses.slice(0, limit) : licenses;

  return (
    <section id="licencias" className="scroll-mt-16 bg-slate-50 py-16 dark:bg-white/[0.02] sm:py-20">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">{t.licenses.eyebrow}</span>
          <h2 className="section-title mt-4">{t.licenses.title}</h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300">
            {t.licenses.lead}
          </p>
        </div>

        <LicenseGrid licenses={shown} whatsapp={whatsapp} className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />

        {shown.length < licenses.length && (
          <div className="mt-10 text-center">
            <Link href={href('/servicios#licencias')} className="btn-ghost">
              {t.licenses.seeAll(licenses.length)} <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
