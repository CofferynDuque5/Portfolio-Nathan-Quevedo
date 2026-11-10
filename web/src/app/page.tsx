import { getSiteContent, SITE_URL } from '@/lib/api';
import { jsonLdHtml } from '@/lib/jsonld';
import Navbar from '@/components/public/Navbar';
import Hero from '@/components/public/Hero';
import About from '@/components/public/About';
import Services from '@/components/public/Services';
import FeaturedProjects from '@/components/public/FeaturedProjects';
import Platforms from '@/components/public/Platforms';
import Licenses from '@/components/public/Licenses';
import HowToOrder from '@/components/public/HowToOrder';
import BannerCTA from '@/components/public/BannerCTA';
import Testimonials from '@/components/public/Testimonials';
import Footer from '@/components/public/Footer';
import FloatingWhatsApp from '@/components/public/FloatingWhatsApp';
import { menuFlags } from '@/components/public/PageShell';
import { getI18n } from '@/i18n';
import { waLink } from '@/lib/utils';
import type { HeroTile, HeroStat } from '@/components/public/Hero';

export default async function HomePage() {
  const { t, locale, href } = await getI18n();
  const content = await getSiteContent(locale);
  const s = content.settings;
  const siteName = s.siteName || 'Nathan Quevedo';

  // Schema.org: negocio de servicios profesionales.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: siteName,
    description: s.tagline,
    url: `${SITE_URL}${href('/') === '/' ? '' : href('/')}`,
    inLanguage: locale,
    email: s.email || content.contactInfo.find((c) => c.type === 'email')?.value || undefined,
    telephone: s.whatsapp || undefined,
    sameAs: content.socialLinks.map((l) => l.url),
    makesOffer: content.services.map((svc) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: svc.title, description: svc.shortDesc || undefined },
    })),
  };


  // La pantalla del inicio: seis plataformas y tres licencias, en el orden del panel.
  const tiles: HeroTile[] = [
    ...content.platforms
      .filter((p) => p.logo)
      .slice(0, 6)
      .map((p) => ({ name: p.name, image: p.logo!, href: waLink(s.whatsapp, t.whatsapp.platform(p.name)), label: t.platforms.order(p.name) })),
    // Una licencia por marca (Office 2021 y Microsoft 365 llevan el mismo logotipo).
    ...content.licenses
      .filter((l, i, all) => l.image && all.findIndex((o) => o.name.split(' ')[0] === l.name.split(' ')[0]) === i)
      .slice(0, 3)
      .map((l) => ({ name: l.name, image: l.image!, href: waLink(s.whatsapp, t.whatsapp.license(l.name)), label: t.platforms.order(l.name) })),
  ];

  // Cifras bajo los botones de la portada (se editan en Configuración general).
  const stats: HeroStat[] = (
    [
      ['statClients', '+2000', t.about.stats.statClients],
      ['statOriginal', '100%', t.about.stats.statOriginal],
      ['statSupport', '24/7', t.about.stats.statSupport],
    ] as const
  )
    .map(([key, fallback, label]) => ({ value: (s[key] ?? fallback).trim(), label }))
    .filter((st) => st.value);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />

      <Navbar siteName={siteName} {...menuFlags(content)} />
      {/* La home presenta la oferta: primero lo que se puede pedir y cómo,
          luego los servicios y quién soy. Las preguntas frecuentes y el
          formulario viven en /contacto. */}
      <main id="contenido" tabIndex={-1} className="outline-none">
        <Hero slides={content.heroSlides} tagline={s.tagline} tiles={tiles} stats={stats} />
        <HowToOrder />
        <Platforms platforms={content.platforms} whatsapp={s.whatsapp} />
        <Licenses licenses={content.licenses} whatsapp={s.whatsapp} />
        <Services services={content.services} whatsapp={s.whatsapp} />
        <About title={s.aboutTitle || t.about.titleFor(siteName)} text={s.aboutText || ''} settings={s} />
        <FeaturedProjects projects={content.projects} />
        <Testimonials
          testimonials={content.testimonials}
          eyebrow={t.testimonials.eyebrow}
          title={t.testimonials.title}
          ratingLabel={t.testimonials.rating}
        />
        <BannerCTA banner={content.banners[0]} />
      </main>
      <Footer siteName={siteName} tagline={s.tagline} social={content.socialLinks} {...menuFlags(content)} />
      <FloatingWhatsApp phone={s.whatsapp} />
    </>
  );
}
