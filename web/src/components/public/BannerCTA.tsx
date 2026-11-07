import { ArrowRight } from 'lucide-react';
import Reveal from '@/components/Reveal';
import { Banner } from '@/lib/types';
import { getI18n } from '@/i18n';
import { sectionLink } from '@/lib/utils';

export default async function BannerCTA({ banner }: { banner?: Banner }) {
  if (!banner) return null;
  const { t, href } = await getI18n();

  return (
    <section className="pb-16 pt-4 sm:pb-24">
      <div className="container-x">
        <Reveal>
          <div className="relative grid gap-6 overflow-hidden rounded-[1.75rem] bg-signal px-7 py-10 text-ink sm:px-12 sm:py-12 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <h2 className="text-2xl font-semibold leading-tight sm:text-3xl">{banner.title}</h2>
              {banner.subtitle && <p className="mt-3 max-w-2xl text-ink/80">{banner.subtitle}</p>}
            </div>
            <a href={href(sectionLink(banner.link || '#contacto'))} className="btn-dark justify-self-start px-7 py-3.5 text-base">
              {t.common.contactNow} <ArrowRight size={18} />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
