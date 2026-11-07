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
  const link = 'inline-flex min-h-11 items-center hover:text-brand-600 sm:min-h-0';

  return (
    <footer className="border-t border-slate-200/60 bg-slate-50 py-14 dark:border-white/10 dark:bg-white/[0.02]">
      <div className="container-x">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 text-lg font-bold">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-600 text-sm text-white">
                {siteName.charAt(0)}
              </span>
              {siteName}
            </div>
            <p className="mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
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
                  className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-slate-300"
                >
                  <Icon name={s.icon} size={18} />
                </a>
              ))}
            </div>
            )}
          </div>

          <div>
            <h2 className="text-sm font-semibold">{t.links}</h2>
            <ul className="mt-3 text-sm text-slate-500 sm:mt-4 sm:space-y-2 dark:text-slate-400">
              <li><a href={href('/servicios')} className={link}>{t.services}</a></li>
              {hasProjects && <li><a href={href('/proyectos')} className={link}>{t.projects}</a></li>}
              {hasPosts && <li><a href={href('/blog')} className={link}>{t.blog}</a></li>}
              <li><a href={href('/sobre-mi')} className={link}>{t.about}</a></li>
              <li><a href={href('/servicios#licencias')} className={link}>{t.licenses}</a></li>
              <li><a href={href('/sobre-mi#proceso')} className={link}>{t.process}</a></li>
              <li><a href={href('/contacto#faq')} className={link}>{t.faq}</a></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold">{t.contact}</h2>
            <ul className="mt-3 text-sm text-slate-500 sm:mt-4 sm:space-y-2 dark:text-slate-400">
              <li><a href={href('/contacto')} className={link}>{t.contactForm}</a></li>
              <li><PrivacyPreferencesButton className={link} /></li>
            </ul>
          </div>
        </div>

        <p className="mt-12 border-t border-slate-200/60 pt-6 text-center text-sm text-slate-500 sm:text-left dark:border-white/10 dark:text-slate-400">
          © {year} {siteName}. {t.rights}
        </p>
      </div>
    </footer>
  );
}
