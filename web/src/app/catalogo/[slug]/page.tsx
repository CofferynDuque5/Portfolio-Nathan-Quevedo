import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCatalogItem, getSiteContent, SITE_URL } from '@/lib/api';
import { getI18n, languageAlternates, LOCALE_META } from '@/i18n';
import { defaultOgImages } from '@/lib/seo';
import PageShell from '@/components/public/PageShell';
import { CatalogItemView } from '@/components/public/CatalogDetail';
import { isSection } from '@/components/public/Catalog';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { t, locale, href } = await getI18n();
  const page = await getCatalogItem(slug, locale);
  if (!page) return { title: t.detail.notFound, robots: { index: false, follow: false } };
  const item = page.item;
  const image = page.kind === 'platform' ? page.item.logo : page.item.image;
  const title = item.name;
  const description = item.description || t.catalog.lead;
  const path = href(`/catalogo/${item.slug}`);
  const images = image ? [{ url: image, alt: item.name }] : defaultOgImages(locale, t.pages.home.ogAlt);
  return {
    title,
    description,
    alternates: { canonical: path, languages: languageAlternates(`/catalogo/${item.slug}`) },
    openGraph: { type: 'website', locale: LOCALE_META[locale].og, url: `${SITE_URL}${path}`, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images: images.map((i) => i.url) },
  };
}

export default async function CatalogItemPage({ params }: Params) {
  const { slug } = await params;
  const { locale, href } = await getI18n();
  const [page, content] = await Promise.all([getCatalogItem(slug, locale), getSiteContent(locale)]);
  if (!page) notFound();

  const item = page.item;
  const section = isSection(item.section) ? item.section : page.kind === 'platform' ? 'cine' : 'software';
  const sameSection = (s?: string | null, fallback = 'cine') => (isSection(s) ? s : fallback) === section;
  const related = [
    ...content.platforms.filter((p) => sameSection(p.section, 'cine')),
    ...content.licenses.filter((l) => sameSection(l.section, 'software')),
  ].filter((r) => r.slug !== item.slug);

  const image = page.kind === 'platform' ? page.item.logo : page.item.image;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    inLanguage: locale,
    name: item.name,
    description: item.description || undefined,
    url: `${SITE_URL}${href(`/catalogo/${item.slug}`)}`,
    image: image ? new URL(image, SITE_URL).toString() : undefined,
    provider: { '@type': 'Person', name: content.settings.siteName || 'Nathan Quevedo' },
  };

  return (
    <PageShell content={content} jsonLd={jsonLd}>
      <CatalogItemView
        kind={page.kind}
        item={item}
        combos={page.combos}
        allPlatforms={content.platforms}
        related={related}
        whatsapp={content.settings.whatsapp}
      />
    </PageShell>
  );
}
