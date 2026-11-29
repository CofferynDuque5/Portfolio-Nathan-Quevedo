import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCombo, getSiteContent, SITE_URL } from '@/lib/api';
import { getI18n, languageAlternates, LOCALE_META } from '@/i18n';
import { defaultOgImages } from '@/lib/seo';
import PageShell from '@/components/public/PageShell';
import { ComboView } from '@/components/public/CatalogDetail';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { t, locale, href } = await getI18n();
  const page = await getCombo(slug, locale);
  if (!page) return { title: t.detail.notFound, robots: { index: false, follow: false } };
  const title = page.item.name;
  const description = page.item.description || page.platforms.map((p) => p.name).join(' + ');
  const path = href(`/catalogo/combos/${page.item.slug}`);
  const images = defaultOgImages(locale, t.pages.home.ogAlt);
  return {
    title,
    description,
    alternates: { canonical: path, languages: languageAlternates(`/catalogo/combos/${page.item.slug}`) },
    openGraph: { type: 'website', locale: LOCALE_META[locale].og, url: `${SITE_URL}${path}`, title, description, images },
  };
}

export default async function ComboPage({ params }: Params) {
  const { slug } = await params;
  const { locale } = await getI18n();
  const [page, content] = await Promise.all([getCombo(slug, locale), getSiteContent(locale)]);
  if (!page || page.platforms.length < 2) notFound();
  return (
    <PageShell content={content}>
      <ComboView combo={page.item} platforms={page.platforms} whatsapp={content.settings.whatsapp} />
    </PageShell>
  );
}
