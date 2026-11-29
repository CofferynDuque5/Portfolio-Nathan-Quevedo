import { ReactNode } from 'react';
import { SiteContent } from '@/lib/types';
import { jsonLdHtml } from '@/lib/jsonld';
import Navbar from './Navbar';
import Footer from './Footer';
import FloatingWhatsApp from './FloatingWhatsApp';

/** Qué secciones con contenido propio enlazan el menú y el pie. */
export function menuFlags(content: SiteContent) {
  return { hasProjects: content.projects.length > 0, hasPosts: Boolean(content.hasPosts) };
}

/** Estructura común de las páginas interiores: menú, contenido, pie y WhatsApp. */
export default function PageShell({
  content,
  jsonLd,
  children,
}: {
  content: SiteContent;
  jsonLd?: object;
  children: ReactNode;
}) {
  const s = content.settings;
  const siteName = s.siteName || 'Nathan Quevedo';
  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />}
      <Navbar siteName={siteName} {...menuFlags(content)} />
      <main id="contenido" tabIndex={-1} className="pb-24 outline-none sm:pb-32">{children}</main>
      <Footer siteName={siteName} tagline={s.tagline} social={content.socialLinks} whatsapp={s.whatsapp} hasCombos={Boolean(content.combos?.length)} {...menuFlags(content)} />
      <FloatingWhatsApp phone={s.whatsapp} />
    </>
  );
}
