import Link from 'next/link';
import { getSiteContent } from '@/lib/api';
import { getI18n } from '@/i18n';
import PageShell from '@/components/public/PageShell';

/** 404 con el menú y el pie del sitio, y atajos a las páginas principales. */
export default async function NotFound() {
  const { t: dict, locale, href } = await getI18n();
  const content = await getSiteContent(locale);
  const t = dict.notFound;
  const shortcuts = [
    { href: href('/servicios'), label: dict.nav.services },
    { href: href('/servicios#plataformas'), label: dict.nav.streaming },
    { href: href('/sobre-mi'), label: dict.nav.about },
    { href: href('/contacto'), label: dict.nav.contact },
  ];
  return (
    <PageShell content={content}>
      <div className="container-x pt-32 text-center sm:pt-40">
        <p className="text-7xl font-extrabold text-brand-600">404</p>
        <h1 className="mt-4 text-2xl font-bold">{t.title}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{t.text}</p>
        <Link href={href('/')} className="btn-primary mt-6 inline-flex">{t.back}</Link>
        <p className="mt-10 text-sm text-slate-600 dark:text-slate-400">{t.explore}</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {shortcuts.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="btn-ghost">{l.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
