import { ArrowUpRight, Clapperboard, Gamepad2, Headphones, KeyRound, Layers, MessageCircle, Play, Sparkles, Star, Trophy, type LucideIcon } from 'lucide-react';
import { Combo, License, Platform } from '@/lib/types';
import { cn, waLink } from '@/lib/utils';
import { getI18n, getT } from '@/i18n';
import CatalogSearch, { type SearchItem } from './CatalogSearch';
import { tileSrcSet } from '@/lib/tileImage';

type Dict = Awaited<ReturnType<typeof getT>>;

/** Tienda de streaming de Nathan: se enlaza con discreción al final del catálogo y en el pie. */
export const STREAMING_STORE_URL = 'https://nvstreaming.nvcorx.com/';

/** Secciones del catálogo, en orden. Lo que no tiene sección va a la de su tipo. */
export const CATALOG_SECTIONS = ['cine', 'deportes', 'musica', 'ia', 'gaming', 'software'] as const;
export type CatalogSection = (typeof CATALOG_SECTIONS)[number];

/**
 * Descripciones genéricas del contenido base ("Suscripción premium a Netflix."):
 * no aportan nada bajo el nombre, así que no se muestran.
 */
const GENERIC = [
  (n: string) => `Suscripción premium a ${n}.`,
  (n: string) => `Licencia original de ${n}.`,
  (n: string) => `Premium ${n} subscription.`,
  (n: string) => `Genuine ${n} license.`,
];
export const usefulNote = (name: string, d?: string | null) => (d && !GENERIC.some((g) => g(name) === d.trim()) ? d : null);

export const isSection = (s?: string | null): s is CatalogSection => (CATALOG_SECTIONS as readonly string[]).includes(s ?? '');

/** Color (RGB) e icono de la portada de cada sección. */
export const COVER: Record<CatalogSection, { rgb: string; Icon: LucideIcon }> = {
  cine: { rgb: '234,88,12', Icon: Clapperboard },
  deportes: { rgb: '22,163,74', Icon: Trophy },
  musica: { rgb: '13,148,136', Icon: Headphones },
  ia: { rgb: '59,130,246', Icon: Sparkles },
  gaming: { rgb: '225,29,72', Icon: Gamepad2 },
  software: { rgb: '134,167,207', Icon: KeyRound },
};

/**
 * Portada de una sección: fondo carbón con la luz del color de la sección,
 * su icono, el título y, a la derecha, un abanico con los logotipos de sus
 * primeras apps. Es HTML (no una imagen), así que sirve en los dos idiomas y
 * cambia sola al editar el catálogo en el panel.
 */
function SectionCover({
  section,
  title,
  meta,
  images,
}: {
  section: CatalogSection;
  title: string;
  meta: string;
  images: string[];
}) {
  const { rgb, Icon } = COVER[section];
  // La primera app de la sección queda delante (se pinta la última).
  const fan = images.slice(0, 4).reverse();
  // Posición y giro de cada baldosa del abanico (de atrás hacia delante).
  const spots = [
    'right-[42%] top-[18%] -rotate-[10deg]',
    'right-[24%] top-[6%] -rotate-[3deg]',
    'right-[6%] top-[16%] rotate-[5deg]',
    'right-[-8%] top-[34%] rotate-[12deg]',
  ];
  return (
    <div
      className="bg-scan relative isolate flex min-h-[176px] items-end overflow-hidden rounded-2xl bg-ink-deep p-5 ring-1 ring-white/10 sm:min-h-[220px] sm:p-8"
      style={{
        backgroundImage: `radial-gradient(70% 130% at 100% 0%, rgba(${rgb},0.7), transparent 65%), radial-gradient(60% 90% at 0% 100%, rgba(${rgb},0.22), transparent 70%)`,
      }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[62%] sm:w-[52%]">
        {fan.map((src, n) => (
          <span
            key={src}
            className={cn(
              'absolute w-[46%] overflow-hidden rounded-lg shadow-screen ring-1 ring-white/15',
              spots[n + (4 - fan.length)]
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} {...tileSrcSet(src, '(min-width: 640px) 200px, 45vw')} alt="" width={640} height={360} loading="lazy" decoding="async" className="block aspect-video w-full object-cover" />
          </span>
        ))}
      </div>
      {/* Velo para que el título se lea: en el móvil tapa el abanico; en pantallas grandes queda detrás. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-ink-deep via-ink-deep/80 to-transparent sm:-z-20 sm:via-ink-deep/40" />
      <div className="relative max-w-[70%] sm:max-w-[55%]">
        <span
          className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-white/15"
          style={{ backgroundColor: `rgba(${rgb},0.22)`, color: `rgb(${rgb})` }}
        >
          <Icon size={20} />
        </span>
        <h3 className="mt-4 font-display text-xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">{title}</h3>
        <p className="mt-2 text-sm text-slate-300">{meta}</p>
      </div>
    </div>
  );
}

/** Ancla de una sección del catálogo (#catalogo-cine, #catalogo-ia...). */
export const sectionId = (key: CatalogSection) => `catalogo-${key}`;

type Item = {
  key: string;
  name: string;
  slug: string;
  image?: string | null;
  price?: string | null;
  description?: string | null;
  featured?: boolean;
  message: string;
};

/** Destacados primero; el resto conserva el orden del panel. */
const featuredFirst = <T extends { featured?: boolean }>(items: T[]) =>
  [...items.filter((i) => i.featured), ...items.filter((i) => !i.featured)];

/**
 * Plataformas y licencias juntas, agrupadas por sección y en el orden del
 * panel (primero las plataformas, y dentro de cada sección los destacados).
 * Solo devuelve las secciones con algo.
 */
export function groupCatalog(platforms: Platform[], licenses: License[], t: Dict) {
  const items: [CatalogSection, Item][] = [
    ...platforms.map((p): [CatalogSection, Item] => [
      isSection(p.section) ? p.section : 'cine',
      { key: `p${p.id}`, name: p.name, slug: p.slug, image: p.logo, price: p.price, description: p.description, featured: p.featured, message: t.whatsapp.platform(p.name) },
    ]),
    ...licenses.map((l): [CatalogSection, Item] => [
      isSection(l.section) ? l.section : 'software',
      { key: `l${l.id}`, name: l.name, slug: l.slug, image: l.image, price: l.price, description: l.description, featured: l.featured, message: t.whatsapp.license(l.name) },
    ]),
  ];
  return CATALOG_SECTIONS.map((key) => ({ key, items: featuredFirst(items.filter(([s]) => s === key).map(([, i]) => i)) })).filter(
    (g) => g.items.length > 0
  );
}

/** Imagen de una app (o un icono si no tiene). */
function TileImage({ image, dark }: { image?: string | null; dark?: boolean }) {
  return (
    <span className={`tile ${dark ? 'ring-white/10' : ''}`}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} {...tileSrcSet(image, '(min-width: 640px) 200px, 42vw')} alt="" width={640} height={360} loading="lazy" decoding="async" />
      ) : (
        <span className="grid h-full place-items-center bg-ink-soft text-white">
          <Play size={28} />
        </span>
      )}
    </span>
  );
}

/**
 * Una app como en un televisor: la baldosa con su logotipo y, debajo, el
 * nombre. La baldosa y el nombre abren su ficha; "Pedir" abre WhatsApp con el
 * mensaje ya escrito ("Hola, vengo del catálogo de servicios. Quiero pedir Netflix.").
 */
export function AppTileCard({
  name,
  image,
  price,
  note,
  href,
  detailHref,
  detailLabel,
  label,
  orderShort,
  featured,
  featuredLabel,
  dark = false,
}: {
  name: string;
  image?: string | null;
  price?: string | null;
  /** Línea corta bajo el nombre (en /servicios, la descripción). */
  note?: string | null;
  href: string;
  /** Ficha de la app; sin ella, toda la tarjeta es el botón de pedido. */
  detailHref?: string;
  detailLabel?: string;
  label: string;
  orderShort: string;
  featured?: boolean;
  featuredLabel?: string;
  dark?: boolean;
}) {
  const badge = featured && featuredLabel && (
    <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-md bg-signal px-1.5 py-0.5 text-[11px] font-semibold text-ink shadow">
      <Star size={11} fill="currentColor" /> {featuredLabel}
    </span>
  );
  const order = (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
        dark
          ? 'bg-white/10 text-white hover:bg-signal hover:text-ink group-hover:bg-signal group-hover:text-ink'
          : 'bg-ink/[0.06] text-ink hover:bg-signal group-hover:bg-signal dark:bg-white/10 dark:text-white dark:hover:text-ink dark:group-hover:text-ink'
      }`}
    >
      <MessageCircle size={13} /> {orderShort}
    </span>
  );
  const text = (
    <span className="min-w-0">
      <span className={`line-clamp-2 text-sm font-semibold leading-snug ${dark ? 'text-white' : ''}`}>{name}</span>
      {price && <span className={`block text-sm ${dark ? 'text-steel' : 'text-brand-600 dark:text-brand-300'}`}>{price}</span>}
      {note && <span className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">{note}</span>}
    </span>
  );

  if (!detailHref) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} data-track-label={name} className="group relative block rounded-xl">
        {badge}
        <TileImage image={image} dark={dark} />
        <span className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
          {text}
          {order}
        </span>
      </a>
    );
  }

  return (
    <div className="relative">
      {badge}
      <a href={detailHref} aria-label={detailLabel} className="block rounded-xl transition hover:-translate-y-0.5">
        <TileImage image={image} dark={dark} />
      </a>
      <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
        <a href={detailHref} className="min-w-0 rounded hover:underline">
          {text}
        </a>
        <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} data-track-label={name} className="rounded-lg">
          {order}
        </a>
      </div>
    </div>
  );
}

/** Tarjeta de un combo: logotipos de sus plataformas superpuestos, nombre y número de apps. */
function ComboCard({ combo, platforms, href, dark, t }: { combo: Combo; platforms: Platform[]; href: string; dark: boolean; t: Dict }) {
  const logos = platforms.map((p) => p.logo).filter((x): x is string => Boolean(x)).slice(0, 4);
  return (
    <a
      href={href}
      title={t.catalog.combos.see(combo.name)}
      className={cn(
        'group relative flex h-full flex-col gap-4 rounded-2xl p-5 ring-1 transition hover:-translate-y-0.5',
        dark ? 'bg-white/[0.04] ring-white/10 hover:ring-signal/60' : 'bg-white ring-slate-200 hover:ring-signal dark:bg-white/[0.04] dark:ring-white/10'
      )}
    >
      {combo.featured && (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-signal px-1.5 py-0.5 text-[11px] font-semibold text-ink">
          <Star size={11} fill="currentColor" /> {t.catalog.featured}
        </span>
      )}
      <span className="flex -space-x-6">
        {logos.map((src, n) => (
          <span key={src} className="w-24 overflow-hidden rounded-lg shadow-screen ring-2 ring-ink-deep" style={{ zIndex: 10 - n }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} {...tileSrcSet(src, '96px')} alt="" width={640} height={360} loading="lazy" className="block aspect-video w-full object-cover" />
          </span>
        ))}
      </span>
      <span className="min-w-0">
        <span className={cn('block font-display text-lg font-semibold leading-tight', dark && 'text-white')}>{combo.name}</span>
        <span className={cn('mt-1 block text-sm', dark ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400')}>
          {[t.catalog.combos.count(platforms.length), combo.price].filter(Boolean).join(' · ')}
        </span>
        {combo.description && (
          <span className={cn('mt-2 line-clamp-2 block text-sm', dark ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300')}>
            {combo.description}
          </span>
        )}
      </span>
      <span className={cn('mt-auto inline-flex items-center gap-1 text-sm font-semibold', dark ? 'text-signal' : 'text-signal-deep dark:text-signal')}>
        {t.catalog.combos.see(combo.name)} <ArrowUpRight size={15} />
      </span>
    </a>
  );
}

/** Plataformas de un combo, en el orden en que se guardaron. */
export function comboPlatforms(combo: Combo, platforms: Platform[]) {
  return combo.platformIds
    .split(',')
    .map((id) => platforms.find((p) => String(p.id) === id.trim()))
    .filter((p): p is Platform => Boolean(p));
}

/**
 * Catálogo completo por secciones (cine, deportes, música, IA, gaming y
 * software), con buscador y combos. En el inicio va sobre fondo oscuro; en
 * /servicios, claro y con la descripción de cada app. En el móvil cada
 * sección es una fila que se desliza.
 */
export default async function Catalog({
  platforms,
  licenses,
  combos = [],
  whatsapp,
  variant = 'home',
}: {
  platforms: Platform[];
  licenses: License[];
  combos?: Combo[];
  whatsapp?: string;
  variant?: 'home' | 'page';
}) {
  const { t, href } = await getI18n();
  const groups = groupCatalog(platforms, licenses, t);
  if (!groups.length) return null;
  const dark = variant === 'home';
  const detail = (slug: string) => href(`/catalogo/${slug}`);
  const shownCombos = featuredFirst(combos)
    .map((c) => ({ combo: c, platforms: comboPlatforms(c, platforms) }))
    .filter((c) => c.platforms.length >= 2);

  const searchItems: SearchItem[] = [
    ...groups.flatMap((g) =>
      g.items.map((i) => ({
        key: i.key,
        name: i.name,
        image: i.image ?? null,
        price: i.price ?? null,
        section: t.catalog.sections[g.key].title,
        keywords: usefulNote(i.name, i.description) ?? '',
        href: detail(i.slug),
        orderHref: waLink(whatsapp, i.message),
      }))
    ),
    ...shownCombos.map(({ combo, platforms: ps }) => ({
      key: `c${combo.id}`,
      name: combo.name,
      image: ps[0]?.logo ?? null,
      price: combo.price ?? null,
      section: t.catalog.combos.title,
      keywords: ps.map((p) => p.name).join(' '),
      href: href(`/catalogo/combos/${combo.slug}`),
      orderHref: waLink(whatsapp, t.whatsapp.combo(combo.name)),
    })),
  ];

  const combosBlock = shownCombos.length > 0 && (
    <div id="catalogo-combos" className="scroll-mt-24">
      <div className={cn('flex items-center gap-3', dark && 'text-white')}>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-signal/15 text-signal ring-1 ring-signal/30">
          <Layers size={20} />
        </span>
        <div>
          <h3 className="font-display text-xl font-semibold leading-tight sm:text-2xl">{t.catalog.combos.title}</h3>
          <p className={cn('text-sm', dark ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400')}>{t.catalog.combos.note}</p>
        </div>
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shownCombos.map(({ combo, platforms: ps }) => (
          <li key={combo.id}>
            <ComboCard combo={combo} platforms={ps} href={href(`/catalogo/combos/${combo.slug}`)} dark={dark} t={t} />
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section
      id="plataformas"
      aria-labelledby="h-catalogo"
      className={cn(
        'relative isolate scroll-mt-24 overflow-hidden py-16 sm:py-24',
        dark && 'bg-scan bg-ink text-white'
      )}
    >
      {dark && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_100%_0%,rgba(58,106,165,0.35),transparent_70%),radial-gradient(40%_50%_at_0%_100%,rgba(255,122,26,0.12),transparent_70%)]"
        />
      )}
      <div className="container-x">
        <div className="max-w-2xl">
          <span className={cn('eyebrow', dark && 'text-brand-200 dark:text-brand-200')}>{t.catalog.eyebrow}</span>
          <h2 id="h-catalogo" className={cn('section-title mt-4', dark && 'text-white')}>
            {t.catalog.title}
          </h2>
          <p className={cn('mt-4', dark ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300')}>{t.catalog.lead}</p>
        </div>

        <CatalogSearch
          items={searchItems}
          dark={dark}
          whatsappAsk={waLink(whatsapp, t.whatsapp.ask('__Q__'))}
          labels={{
            label: t.catalog.search.label,
            placeholder: t.catalog.search.placeholder,
            one: t.catalog.search.results(1),
            many: t.catalog.search.results(2).replace('2', '{n}'),
            empty: t.catalog.search.empty('{q}'),
            emptyHint: t.catalog.search.emptyHint,
            ask: t.catalog.search.ask,
            clear: t.catalog.search.clear,
            orderShort: t.platforms.orderShort,
          }}
          targetId={`catalogo-grupos-${variant}`}
        />

        <div id={`catalogo-grupos-${variant}`}>
          {(groups.length > 1 || shownCombos.length > 0) && (
            <nav aria-label={t.catalog.sectionsLabel} className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {groups.map((g) => (
                <a
                  key={g.key}
                  href={`#${sectionId(g.key)}`}
                  className={cn(
                    'shrink-0 rounded-lg border px-3.5 py-2 text-sm font-medium transition',
                    dark
                      ? 'border-white/15 text-slate-200 hover:border-white/40 hover:text-white'
                      : 'border-slate-200 text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:border-white/15 dark:text-slate-300 dark:hover:border-white/40 dark:hover:text-white'
                  )}
                >
                  {t.catalog.sections[g.key].title}
                </a>
              ))}
              {shownCombos.length > 0 && (
                <a
                  href="#catalogo-combos"
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-signal/50 px-3.5 py-2 text-sm font-medium transition hover:border-signal',
                    dark ? 'text-signal' : 'text-signal-deep dark:text-signal'
                  )}
                >
                  <Layers size={14} /> {t.catalog.combos.title}
                </a>
              )}
            </nav>
          )}

          <div className="mt-12 space-y-12 sm:space-y-14">
            {groups.map((g) => {
              const s = t.catalog.sections[g.key];
              return (
                <div key={g.key} className="space-y-12 sm:space-y-14">
                  <div id={sectionId(g.key)} className="scroll-mt-24">
                    <SectionCover
                      section={g.key}
                      title={s.title}
                      meta={[s.note, t.catalog.count(g.items.length)].join(' · ')}
                      images={g.items.map((i) => i.image).filter((x): x is string => Boolean(x))}
                    />
                    <ul className="-mx-5 mt-6 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 pt-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-7 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 xl:grid-cols-6">
                      {g.items.map((i) => (
                        <li key={i.key} className="w-[42%] shrink-0 snap-start sm:w-auto">
                          <AppTileCard
                            name={i.name}
                            image={i.image}
                            price={i.price}
                            note={variant === 'page' ? usefulNote(i.name, i.description) : null}
                            href={waLink(whatsapp, i.message)}
                            detailHref={detail(i.slug)}
                            detailLabel={t.catalog.details(i.name)}
                            label={t.platforms.order(i.name)}
                            orderShort={t.platforms.orderShort}
                            featured={i.featured}
                            featuredLabel={t.catalog.featured}
                            dark={dark}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                  {/* Los combos van justo después del cine, que es lo que más se pide. */}
                  {g.key === groups[0].key && combosBlock}
                </div>
              );
            })}
          </div>
        </div>

        <p className={cn('mt-14 text-sm', dark ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400')}>
          {t.catalog.store.text}{' '}
          <a
            href={STREAMING_STORE_URL}
            target="_blank"
            rel="noopener"
            className={cn('font-medium underline underline-offset-4', dark ? 'text-slate-200 hover:text-white' : 'text-slate-700 hover:text-slate-900 dark:text-slate-200')}
          >
            {t.catalog.store.link}
          </a>
        </p>
      </div>
    </section>
  );
}
