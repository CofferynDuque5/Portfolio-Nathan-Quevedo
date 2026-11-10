import { MessageCircle, Play } from 'lucide-react';
import { Platform } from '@/lib/types';
import { waLink } from '@/lib/utils';
import { getT } from '@/i18n';

type Dict = Awaited<ReturnType<typeof getT>>;

/**
 * Una app como en un televisor: la baldosa con su logotipo y, debajo, el
 * nombre y "Pedir". Todo es el botón de pedido, que abre WhatsApp con el
 * mensaje ya escrito ("Hola, quiero pedir Netflix."). Sirve para plataformas
 * y licencias.
 */
export function AppTileCard({
  name,
  image,
  price,
  href,
  label,
  orderShort,
  dark = false,
}: {
  name: string;
  image?: string | null;
  price?: string | null;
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
      <span className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
        <span className="min-w-0">
          <span className={`block truncate text-sm font-semibold ${dark ? 'text-white' : ''}`}>{name}</span>
          {price && <span className={`block text-sm ${dark ? 'text-steel' : 'text-brand-600 dark:text-brand-300'}`}>{price}</span>}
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

function PlatformCard({ p, t, whatsapp, dark = false }: { p: Platform; t: Dict; whatsapp?: string; dark?: boolean }) {
  return (
    <AppTileCard
      name={p.name}
      image={p.logo}
      price={p.price}
      href={waLink(whatsapp, t.whatsapp.platform(p.name))}
      label={t.platforms.order(p.name)}
      orderShort={t.platforms.orderShort}
      dark={dark}
    />
  );
}

/** Rejilla de plataformas (en /servicios, dentro de la categoría Streaming). */
export async function PlatformGrid({ platforms, whatsapp }: { platforms: Platform[]; whatsapp?: string }) {
  if (!platforms.length) return null;
  const t = await getT();
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
      {platforms.map((p) => (
        <li key={p.id}>
          <PlatformCard p={p} t={t} whatsapp={whatsapp} />
        </li>
      ))}
    </ul>
  );
}

/** Plataformas de la home: todas, como la cuadrícula de apps de un televisor. */
export default async function Platforms({ platforms, whatsapp }: { platforms: Platform[]; whatsapp?: string }) {
  if (!platforms.length) return null;
  const t = await getT();

  return (
    <section id="plataformas" className="bg-scan relative isolate scroll-mt-24 overflow-hidden bg-ink py-16 text-white sm:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_100%_0%,rgba(58,106,165,0.35),transparent_70%),radial-gradient(40%_50%_at_0%_100%,rgba(255,122,26,0.12),transparent_70%)]"
      />
      <div className="container-x">
        <div className="max-w-2xl">
          <span className="eyebrow text-brand-200 dark:text-brand-200">{t.platforms.eyebrow}</span>
          <h2 className="section-title mt-4 text-white">{t.platforms.title}</h2>
          <p className="mt-4 text-slate-300">{t.platforms.lead}</p>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {platforms.map((p) => (
            <li key={p.id}>
              <PlatformCard p={p} t={t} whatsapp={whatsapp} dark />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
