import { SocialLink } from '@/lib/types';
import { Icon } from '@/lib/icon';
import PrivacyPreferencesButton from './PrivacyPreferencesButton';
import { getI18n } from '@/i18n';

export default async function Footer({
  siteName,
  tagline,
  social,
  hasProjects = false,
  hasPosts = false,
}: {
  siteName: string;
  tagline?: string;
  social: SocialLink[];
  hasProjects?: boolean;
  hasPosts?: boolean;
}) {
  const year = 2026;
  const { t: dict, href } = await getI18n();
  const t = dict.footer;
  // En el móvil cada enlace ocupa 44 px de alto para tocarlo con el dedo.
  const link = 'inline-flex min-h-11 items-center hover:text-white sm:min-h-0';

  return (
    <footer className="bg-scan bg-ink py-14 text-slate-300 dark:bg-ink-deep dark:border-t dark:border-white/10">
      <div className="container-x">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5 font-display text-base font-semibold text-white">
              <span aria-hidden className="grid h-7 w-10 place-items-center rounded-md bg-signal text-xs font-bold text-ink">
                {siteName.charAt(0)}
              </span>
              {siteName}
            </div>
            <p className="mt-3 max-w-sm text-sm text-slate-400">
              {tagline || t.defaultTagline}
            </p>
            {social.length > 0 && (
            <div className="mt-5 flex gap-3">
              {social.map((s) => (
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

          <div>
            <h2 className="font-sans text-sm font-semibold text-white">{t.links}</h2>
            <ul className="mt-3 text-sm text-slate-400 sm:mt-4 sm:space-y-2">
              <li><a href={href('/servicios')} className={link}>{t.services}</a></li>
              {hasProjects && <li><a href={href('/proyectos')} className={link}>{t.projects}</a></li>}
              {hasPosts && <li><a href={href('/blog')} className={link}>{t.blog}</a></li>}
              <li><a href={href('/sobre-mi')} className={link}>{t.about}</a></li>
              <li><a href={href('/servicios#catalogo-software')} className={link}>{t.licenses}</a></li>
              <li><a href={href('/sobre-mi#proceso')} className={link}>{t.process}</a></li>
              <li><a href={href('/contacto#faq')} className={link}>{t.faq}</a></li>
            </ul>
          </div>

          <div>
            <h2 className="font-sans text-sm font-semibold text-white">{t.contact}</h2>
            <ul className="mt-3 text-sm text-slate-400 sm:mt-4 sm:space-y-2">
              <li><a href={href('/contacto')} className={link}>{t.contactForm}</a></li>
              <li><PrivacyPreferencesButton className={link} /></li>
            </ul>
          </div>
        </div>

        <p className="mt-12 border-t border-white/10 pt-6 text-center text-sm text-slate-400 sm:text-left">
          © {year} {siteName}. {t.rights}
        </p>
      </div>
    </footer>
  );
}
