import { ArrowLeft, Check, Layers, Star } from 'lucide-react';
import { Combo, License, Platform } from '@/lib/types';
import { SITE_URL } from '@/lib/api';
import { durationsFor, maxProfilesFor, parseList } from '@/lib/order';
import { cn, waLink } from '@/lib/utils';
import { getI18n } from '@/i18n';
import Markdown from './blog/Markdown';
import OrderForm from './OrderForm';
import { AppTileCard, COVER, isSection, STREAMING_STORE_URL, type CatalogSection } from './Catalog';
import { tileSrcSet } from '@/lib/tileImage';

type I18n = Awaited<ReturnType<typeof getI18n>>;

/** Textos del formulario de pedido (solo cadenas: van a un componente de cliente). */
function orderLabels(t: I18n['t']) {
  const d = t.detail;
  return {
    duration: t.whatsapp.duration,
    profiles: t.whatsapp.profiles,
    includes: t.whatsapp.includes,
    note: t.whatsapp.note,
    link: t.whatsapp.link,
    title: d.orderTitle,
    lead: d.orderLead,
    profileOne: d.profileCount(1),
    profileMany: d.profileCount(2).replace('2', '{n}'),
    fullAccount: d.fullAccount,
    noteField: d.note,
    optional: d.optional,
    notePlaceholder: d.notePlaceholder,
    preview: d.preview,
    send: d.send,
  };
}

/** Panel oscuro con la luz del color de la sección y la imagen (o el abanico de un combo). */
function Showcase({ section, images, featured, featuredLabel }: { section: CatalogSection; images: string[]; featured?: boolean; featuredLabel: string }) {
  const { rgb } = COVER[section];
  return (
    <div
      className="bg-scan relative isolate grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl bg-ink-deep p-8 ring-1 ring-white/10 sm:p-12"
      style={{ backgroundImage: `radial-gradient(80% 90% at 100% 0%, rgba(${rgb},0.6), transparent 65%), radial-gradient(60% 70% at 0% 100%, rgba(${rgb},0.22), transparent 70%)` }}
    >
      {featured && (
        <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-md bg-signal px-2 py-1 text-xs font-semibold text-ink">
          <Star size={12} fill="currentColor" /> {featuredLabel}
        </span>
      )}
      {images.length <= 1 ? (
        <span className="w-full max-w-md overflow-hidden rounded-2xl shadow-screen ring-1 ring-white/15">
          {images[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={images[0]} {...tileSrcSet(images[0], '(min-width: 1024px) 560px, 100vw')} alt="" width={640} height={360} className="block aspect-video w-full object-cover" />
          )}
        </span>
      ) : (
        <span className="relative h-full w-full">
          {images.slice(0, 4).map((src, n, all) => {
            const spread = all.length - 1;
            const x = spread ? (n / spread - 0.5) * 46 : 0;
            const r = spread ? (n / spread - 0.5) * 16 : 0;
            return (
              <span
                key={src}
                className="absolute left-1/2 top-1/2 w-[52%] overflow-hidden rounded-xl shadow-screen ring-1 ring-white/15"
                style={{ transform: `translate(calc(-50% + ${x}%), calc(-50% + ${Math.abs(r)}%)) rotate(${r}deg)`, zIndex: n }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} {...tileSrcSet(src, '(min-width: 1024px) 280px, 50vw')} alt="" width={640} height={360} className="block aspect-video w-full object-cover" />
              </span>
            );
          })}
        </span>
      )}
    </div>
  );
}

function Header({ back, eyebrow, icon, title, price, priceLabel, lead }: {
  back: { href: string; label: string };
  eyebrow: string;
  icon: React.ReactNode;
  title: string;
  price: string;
  priceLabel: string;
  lead?: string | null;
}) {
  return (
    <>
      <a href={back.href} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
        <ArrowLeft size={16} /> {back.label}
      </a>
      <p className="mt-6 flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
        {icon} {eyebrow}
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-lg">
        <span className="sr-only">{priceLabel}: </span>
        <span className="font-semibold text-brand-600 dark:text-brand-300">{price}</span>
      </p>
      {lead && <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">{lead}</p>}
    </>
  );
}

function Trust({ items }: { items: string[] }) {
  return (
    <ul className="mt-6 grid gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-3">
      {items.map((x) => (
        <li key={x} className="inline-flex items-center gap-2">
          <Check size={16} className="shrink-0 text-signal-deep dark:text-signal" /> {x}
        </li>
      ))}
    </ul>
  );
}

/** Ficha de una plataforma o licencia: qué es, qué incluye y el pedido armado. */
export async function CatalogItemView({
  kind,
  item,
  combos,
  allPlatforms,
  related,
  whatsapp,
}: {
  kind: 'platform' | 'license';
  item: Platform | License;
  combos: Combo[];
  allPlatforms: Platform[];
  related: (Platform | License)[];
  whatsapp?: string;
}) {
  const i18n = await getI18n();
  const { t, href } = i18n;
  const section: CatalogSection = isSection(item.section) ? item.section : kind === 'platform' ? 'cine' : 'software';
  const { Icon } = COVER[section];
  const image = 'logo' in item ? item.logo : (item as License).image;
  const path = href(`/catalogo/${item.slug}`);
  const isStreaming = kind === 'platform';
  const features = kind === 'license' ? parseList((item as License).features?.replace(/\n/g, ',')) : [];
  const intro = isStreaming ? t.whatsapp.platform(item.name) : t.whatsapp.license(item.name);

  return (
    <article className="container-x pt-28 sm:pt-36">
      <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="min-w-0">
          <Showcase section={section} images={image ? [image] : []} featured={item.featured} featuredLabel={t.catalog.featured} />
          <div className="mt-8 hidden lg:block">
            <About item={item} features={features} t={t} />
          </div>
        </div>
        <div className="min-w-0">
          <Header
            back={{ href: `${href('/')}#${`catalogo-${section}`}`, label: t.detail.back }}
            eyebrow={t.catalog.sections[section].title}
            icon={<Icon size={16} />}
            title={item.name}
            price={item.price || t.detail.askPrice}
            priceLabel={t.detail.price}
            lead={item.description}
          />
          <Trust items={t.hero.trust} />
          <div className="mt-8">
            <OrderForm
              name={item.name}
              intro={intro}
              durations={isStreaming ? durationsFor(item as Platform, t.detail.defaultDurations) : []}
              maxProfiles={isStreaming ? maxProfilesFor(item as Platform) : 0}
              whatsapp={whatsapp}
              url={`${SITE_URL}${path}`}
              labels={orderLabels(t)}
            />
          </div>
          {isStreaming && (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              {t.catalog.store.text}{' '}
              <a href={STREAMING_STORE_URL} target="_blank" rel="noopener" className="font-medium underline underline-offset-4 hover:text-slate-900 dark:hover:text-white">
                {t.catalog.store.link}
              </a>
            </p>
          )}
          <div className="mt-10 lg:hidden">
            <About item={item} features={features} t={t} />
          </div>
        </div>
      </div>

      {combos.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-xl font-semibold sm:text-2xl">{t.detail.inCombos}</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {combos.map((c) => {
              const names = c.platformIds
                .split(',')
                .map((id) => allPlatforms.find((p) => String(p.id) === id)?.name)
                .filter(Boolean);
              return (
                <li key={c.id}>
                  <a href={href(`/catalogo/combos/${c.slug}`)} className="flex h-full items-start gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200 transition hover:ring-signal dark:bg-white/[0.04] dark:ring-white/10">
                    <Layers size={20} className="mt-0.5 shrink-0 text-signal-deep dark:text-signal" />
                    <span>
                      <span className="block font-semibold">{c.name}</span>
                      <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{names.join(' + ')}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Related items={related} section={section} whatsapp={whatsapp} i18n={i18n} />
    </article>
  );
}

function About({ item, features, t }: { item: Platform | License; features: string[]; t: I18n['t'] }) {
  if (!item.details?.trim() && !features.length) return null;
  return (
    <section>
      <h2 className="font-display text-xl font-semibold sm:text-2xl">{t.detail.features}</h2>
      {features.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
              <Check size={18} className="mt-0.5 shrink-0 text-signal-deep dark:text-signal" /> {f}
            </li>
          ))}
        </ul>
      )}
      {item.details?.trim() && (
        <div className="mt-4 [&_p]:text-base">
          <Markdown source={item.details} />
        </div>
      )}
    </section>
  );
}

function Related({ items, section, whatsapp, i18n }: { items: (Platform | License)[]; section: CatalogSection; whatsapp?: string; i18n: I18n }) {
  const { t, href } = i18n;
  if (!items.length) return null;
  return (
    <section className="mt-16">
      <h2 className="font-display text-xl font-semibold sm:text-2xl">{t.detail.more}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.catalog.sections[section].title}</p>
      <ul className="-mx-5 mt-6 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 pt-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
        {items.slice(0, 6).map((r) => {
          const img = 'logo' in r ? r.logo : (r as License).image;
          const isP = 'logo' in r;
          return (
            <li key={`${isP ? 'p' : 'l'}${r.id}`} className="w-[42%] shrink-0 snap-start sm:w-auto">
              <AppTileCard
                name={r.name}
                image={img}
                price={r.price}
                href={waLink(whatsapp, isP ? t.whatsapp.platform(r.name) : t.whatsapp.license(r.name))}
                detailHref={href(`/catalogo/${r.slug}`)}
                detailLabel={t.catalog.details(r.name)}
                label={t.platforms.order(r.name)}
                orderShort={t.platforms.orderShort}
                featured={r.featured}
                featuredLabel={t.catalog.featured}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Ficha de un combo: sus plataformas y el pedido armado. */
export async function ComboView({ combo, platforms, whatsapp }: { combo: Combo; platforms: Platform[]; whatsapp?: string }) {
  const i18n = await getI18n();
  const { t, href } = i18n;
  const path = href(`/catalogo/combos/${combo.slug}`);
  const images = platforms.map((p) => p.logo).filter((x): x is string => Boolean(x));

  return (
    <article className="container-x pt-28 sm:pt-36">
      <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="min-w-0">
          <Showcase section="cine" images={images} featured={combo.featured} featuredLabel={t.catalog.featured} />
          <section className="mt-8">
            <h2 className="font-display text-xl font-semibold sm:text-2xl">{t.detail.comboIncludes}</h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {platforms.map((p) => (
                <li key={p.id}>
                  <a href={href(`/catalogo/${p.slug}`)} className="block">
                    <span className="tile">
                      {p.logo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.logo} {...tileSrcSet(p.logo, '(min-width: 640px) 160px, 45vw')} alt="" width={640} height={360} loading="lazy" />
                      )}
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold hover:underline">{p.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="min-w-0">
          <Header
            back={{ href: `${href('/')}#catalogo-combos`, label: t.detail.back }}
            eyebrow={t.catalog.combos.title}
            icon={<Layers size={16} />}
            title={combo.name}
            price={combo.price || t.detail.askPrice}
            priceLabel={t.detail.price}
            lead={combo.description}
          />
          <Trust items={t.hero.trust} />
          <div className="mt-8">
            <OrderForm
              name={combo.name}
              intro={t.whatsapp.combo(combo.name)}
              includes={platforms.map((p) => p.name)}
              durations={durationsFor(combo, t.detail.defaultDurations)}
              maxProfiles={maxProfilesFor(combo, true)}
              whatsapp={whatsapp}
              url={`${SITE_URL}${path}`}
              labels={orderLabels(t)}
            />
          </div>
          <p className={cn('mt-4 text-sm text-slate-600 dark:text-slate-400')}>
            {t.catalog.store.text}{' '}
            <a href={STREAMING_STORE_URL} target="_blank" rel="noopener" className="font-medium underline underline-offset-4 hover:text-slate-900 dark:hover:text-white">
              {t.catalog.store.link}
            </a>
          </p>
        </div>
      </div>
    </article>
  );
}
