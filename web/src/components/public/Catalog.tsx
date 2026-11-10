import { MessageCircle, Play } from 'lucide-react';
import { License, Platform } from '@/lib/types';
import { cn, waLink } from '@/lib/utils';
import { getT } from '@/i18n';

type Dict = Awaited<ReturnType<typeof getT>>;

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
const usefulNote = (name: string, d?: string | null) => (d && !GENERIC.some((g) => g(name) === d.trim()) ? d : null);

const isSection = (s?: string | null): s is CatalogSection => (CATALOG_SECTIONS as readonly string[]).includes(s ?? '');

/** Ancla de una sección del catálogo (#catalogo-cine, #catalogo-ia...). */
export const sectionId = (key: CatalogSection) => `catalogo-${key}`;

type Item = {
  key: string;
  name: string;
  image?: string | null;
  price?: string | null;
  description?: string | null;
  message: string;
};

/**
 * Plataformas y licencias juntas, agrupadas por sección y en el orden del
 * panel (primero las plataformas). Solo devuelve las secciones con algo.
 */
export function groupCatalog(platforms: Platform[], licenses: License[], t: Dict) {
  const items: [CatalogSection, Item][] = [
    ...platforms.map((p): [CatalogSection, Item] => [
      isSection(p.section) ? p.section : 'cine',
      { key: `p${p.id}`, name: p.name, image: p.logo, price: p.price, description: p.description, message: t.whatsapp.platform(p.name) },
    ]),
    ...licenses.map((l): [CatalogSection, Item] => [
      isSection(l.section) ? l.section : 'software',
      { key: `l${l.id}`, name: l.name, image: l.image, price: l.price, description: l.description, message: t.whatsapp.license(l.name) },
    ]),
  ];
  return CATALOG_SECTIONS.map((key) => ({ key, items: items.filter(([s]) => s === key).map(([, i]) => i) })).filter(
    (g) => g.items.length > 0
  );
}

/**
 * Una app como en un televisor: la baldosa con su logotipo y, debajo, el
 * nombre y "Pedir". Todo es el botón de pedido, que abre WhatsApp con el
 * mensaje ya escrito ("Hola, quiero pedir Netflix.").
 */
export function AppTileCard({
  name,
  image,
  price,
  note,
  href,
  label,
  orderShort,
  dark = false,
}: {
  name: string;
  image?: string | null;
  price?: string | null;
  /** Línea corta bajo el nombre (en /servicios, la descripción). */
  note?: string | null;
  href: string;
  label: string;
  orderShort: string;
  dark?: boolean;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="group block rounded-xl">
      <span className={`tile ${dark ? 'ring-white/10' : ''}`}>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" width={640} height={360} loading="lazy" decoding="async" />
        ) : (
          <span className="grid h-full place-items-center bg-ink-soft text-white">
            <Play size={28} />
          </span>
        )}
      </span>
      <span className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
        <span className="min-w-0">
          <span className={`line-clamp-2 text-sm font-semibold leading-snug ${dark ? 'text-white' : ''}`}>{name}</span>
          {price && <span className={`block text-sm ${dark ? 'text-steel' : 'text-brand-600 dark:text-brand-300'}`}>{price}</span>}
          {note && <span className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{note}</span>}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
            dark
              ? 'bg-white/10 text-white group-hover:bg-signal group-hover:text-ink'
              : 'bg-ink/[0.06] text-ink group-hover:bg-signal dark:bg-white/10 dark:text-white dark:group-hover:text-ink'
          }`}
        >
          <MessageCircle size={13} /> {orderShort}
        </span>
      </span>
    </a>
  );
}

/**
 * Catálogo completo por secciones (cine, deportes, música, IA, gaming y
 * software). En el inicio va sobre fondo oscuro; en /servicios, claro y con la
 * descripción de cada app. En el móvil cada sección es una fila que se desliza.
 */
export default async function Catalog({
  platforms,
  licenses,
  whatsapp,
  variant = 'home',
}: {
  platforms: Platform[];
  licenses: License[];
  whatsapp?: string;
  variant?: 'home' | 'page';
}) {
  const t = await getT();
  const groups = groupCatalog(platforms, licenses, t);
  if (!groups.length) return null;
  const dark = variant === 'home';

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

        {groups.length > 1 && (
          <nav aria-label={t.catalog.sectionsLabel} className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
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
          </nav>
        )}

        <div className="mt-12 space-y-12 sm:space-y-14">
          {groups.map((g) => {
            const s = t.catalog.sections[g.key];
            return (
              <div key={g.key} id={sectionId(g.key)} className="scroll-mt-24">
                <div
                  className={cn(
                    'flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t pt-5',
                    dark ? 'border-white/10' : 'border-slate-200 dark:border-white/10'
                  )}
                >
                  <h3 className={cn('text-xl font-semibold tracking-tight sm:text-2xl', dark && 'text-white')}>{s.title}</h3>
                  <p className={cn('text-sm', dark ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400')}>
                    {[s.note, t.catalog.count(g.items.length)].join(' · ')}
                  </p>
                </div>
                <ul className="-mx-5 mt-6 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-7 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 xl:grid-cols-6">
                  {g.items.map((i) => (
                    <li key={i.key} className="w-[42%] shrink-0 snap-start sm:w-auto">
                      <AppTileCard
                        name={i.name}
                        image={i.image}
                        price={i.price}
                        note={variant === 'page' ? usefulNote(i.name, i.description) : null}
                        href={waLink(whatsapp, i.message)}
                        label={t.platforms.order(i.name)}
                        orderShort={t.platforms.orderShort}
                        dark={dark}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
