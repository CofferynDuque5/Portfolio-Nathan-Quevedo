import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { SocialLink } from '@/lib/types';
import { Icon } from '@/lib/icon';
import { isProfileUrl, waLink } from '@/lib/utils';
import Logo from '@/components/Logo';
import PrivacyPreferencesButton from './PrivacyPreferencesButton';
import { CATALOG_SECTIONS, COVER, STREAMING_STORE_URL, sectionId } from './Catalog';
import { getI18n } from '@/i18n';

/** Portafolio de quien diseñó y desarrolló el sitio. */
export const DEVELOPER = { name: 'CofferynCode', url: 'https://cofferyncode.nvcorx.com/' };

export default async function Footer({
  siteName,
  tagline,
  social,
  whatsapp,
  hasCombos = false,
  hasProjects = false,
  hasPosts = false,
}: {
  siteName: string;
  tagline?: string;
  social: SocialLink[];
  whatsapp?: string;
  hasCombos?: boolean;
  hasProjects?: boolean;
  hasPosts?: boolean;
}) {
  const year = 2026;
  const { t: dict, href } = await getI18n();
  const t = dict.footer;
  const profiles = social.filter((s) => isProfileUrl(s.url));
  // En el móvil cada enlace ocupa 44 px de alto para tocarlo con el dedo.
  const link = 'inline-flex min-h-11 items-center gap-2 transition hover:text-white sm:min-h-0';
  const heading = 'text-xs font-semibold uppercase tracking-[0.14em] text-slate-500';

  return (
    <footer className="bg-scan relative overflow-hidden bg-ink text-slate-300 dark:border-t dark:border-white/10 dark:bg-ink-deep">
      {/* Línea naranja superior: el mismo trazo diagonal del logo. */}
      <div aria-hidden className="h-1 w-full bg-gradient-to-r from-signal via-signal-soft to-transparent" />

      <div className="container-x py-14">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <a href={href('/')} aria-label={siteName} className="inline-flex text-white">
              <Logo name={siteName} tag={dict.nav.brandTag} onDark size="lg" />
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{tagline || t.defaultTagline}</p>

            {whatsapp && (
              <a
                href={waLink(whatsapp, dict.whatsapp.default)}
                target="_blank"
                rel="noopener noreferrer"
                data-track-label="footer"
                className="btn-primary mt-6 !px-5 !py-2.5"
              >
                <MessageCircle size={17} /> {t.whatsappCta}
              </a>
            )}

            {profiles.length > 0 && (
              <div className="mt-6 flex gap-3">
                {profiles.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.platform}
                    className="grid h-10 w-10 place-items-center rounded-lg border border-white/15 text-slate-300 transition hover:border-signal hover:text-signal"
                  >
                    <Icon name={s.icon} size={18} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-10 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h2 className={heading}>{t.catalog}</h2>
              <ul className="mt-3 text-sm text-slate-400 sm:mt-4 sm:space-y-2.5">
                {CATALOG_SECTIONS.map((key) => (
                  <li key={key}>
                    <a href={href(`/servicios#${sectionId(key)}`)} className={link}>
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: `rgb(${COVER[key].rgb})` }} />
                      {dict.catalog.sections[key].title}
                    </a>
                  </li>
                ))}
                {hasCombos && (
                  <li>
                    <a href={href('/servicios#catalogo-combos')} className={link}>
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-white" />
                      {t.combos}
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h2 className={heading}>{t.site}</h2>
              <ul className="mt-3 text-sm text-slate-400 sm:mt-4 sm:space-y-2.5">
                <li><a href={href('/servicios')} className={link}>{t.services}</a></li>
                {hasProjects && <li><a href={href('/proyectos')} className={link}>{t.projects}</a></li>}
                {hasPosts && <li><a href={href('/blog')} className={link}>{t.blog}</a></li>}
                <li><a href={href('/sobre-mi')} className={link}>{t.about}</a></li>
                <li><a href={href('/sobre-mi#proceso')} className={link}>{t.process}</a></li>
                <li><a href={href('/contacto#faq')} className={link}>{t.faq}</a></li>
              </ul>
            </div>

            <div>
              <h2 className={heading}>{t.contact}</h2>
              <ul className="mt-3 text-sm text-slate-400 sm:mt-4 sm:space-y-2.5">
                <li><a href={href('/contacto')} className={link}>{t.contactForm}</a></li>
                <li><PrivacyPreferencesButton className={link} /></li>
              </ul>

              {/* La tienda va aparte y discreta: no compite con los pedidos del catálogo. */}
              <a
                href={STREAMING_STORE_URL}
                target="_blank"
                rel="noopener"
                className="group mt-6 block rounded-xl border border-white/10 px-4 py-3 text-sm transition hover:border-signal/60"
              >
                <span className="flex items-center justify-between gap-2 font-semibold text-white">
                  {t.store}
                  <ArrowUpRight size={16} className="text-slate-500 transition group-hover:text-signal" />
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">{t.storeNote}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {siteName}. {t.rights}</p>
          <p>
            {t.madeBy}:{' '}
            <a
              href={DEVELOPER.url}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-slate-300 underline decoration-signal/60 underline-offset-4 transition hover:text-white hover:decoration-signal sm:min-h-0"
            >
              {DEVELOPER.name}
              <ArrowUpRight size={14} />
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
