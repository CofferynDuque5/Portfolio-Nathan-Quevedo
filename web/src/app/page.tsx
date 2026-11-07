import { getSiteContent, SITE_URL } from '@/lib/api';
import { jsonLdHtml } from '@/lib/jsonld';
import Navbar from '@/components/public/Navbar';
import Hero from '@/components/public/Hero';
import About from '@/components/public/About';
import Services from '@/components/public/Services';
import FeaturedProjects from '@/components/public/FeaturedProjects';
import Platforms from '@/components/public/Platforms';
import Licenses from '@/components/public/Licenses';
import LogosMarquee from '@/components/public/LogosMarquee';
import BannerCTA from '@/components/public/BannerCTA';
import Testimonials from '@/components/public/Testimonials';
import Footer from '@/components/public/Footer';
import FloatingWhatsApp from '@/components/public/FloatingWhatsApp';
import { menuFlags } from '@/components/public/PageShell';
import { getI18n } from '@/i18n';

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


  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />

      <Navbar siteName={siteName} {...menuFlags(content)} />
      {/* La home presenta la oferta; el proceso vive en /sobre-mi y las
          preguntas frecuentes y el formulario, en /contacto. */}
      <main id="contenido" tabIndex={-1} className="outline-none">
        <Hero slides={content.heroSlides} tagline={s.tagline} />
        <LogosMarquee logos={content.logos} />
        <About title={s.aboutTitle || t.about.titleFor(siteName)} text={s.aboutText || ''} settings={s} />
        <Services services={content.services} whatsapp={s.whatsapp} />
        <FeaturedProjects projects={content.projects} />
        <Testimonials
          testimonials={content.testimonials}
          eyebrow={t.testimonials.eyebrow}
          title={t.testimonials.title}
          ratingLabel={t.testimonials.rating}
        />
        <Platforms platforms={content.platforms} whatsapp={s.whatsapp} />
        <Licenses licenses={content.licenses} whatsapp={s.whatsapp} limit={6} />
        <BannerCTA banner={content.banners[0]} />
      </main>
      <Footer siteName={siteName} tagline={s.tagline} social={content.socialLinks} {...menuFlags(content)} />
      <FloatingWhatsApp phone={s.whatsapp} />
    </>
  );
}
