import { MessageCircle, Play } from 'lucide-react';
import { Platform } from '@/lib/types';
import { waLink } from '@/lib/utils';
import { getT } from '@/i18n';

type Dict = Awaited<ReturnType<typeof getT>>;

/**
 * Tarjeta de una plataforma: toda ella es el botón de pedido, que abre
 * WhatsApp con un mensaje ya escrito ("Hola, quiero pedir Netflix.").
 */
function PlatformCard({
  p,
  t,
  whatsapp,
  hidden = false,
  className = '',
}: {
  p: Platform;
  t: Dict;
  whatsapp?: string;
  /** Copia decorativa del carrusel: fuera del lector de pantalla y del tabulador. */
  hidden?: boolean;
  className?: string;
}) {
  return (
    <a
      href={waLink(whatsapp, t.whatsapp.platform(p.name))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={hidden ? undefined : t.platforms.order(p.name)}
      tabIndex={hidden ? -1 : undefined}
      className={`card group flex flex-col items-center justify-center gap-3 text-center transition hover:-translate-y-1 hover:border-brand-500/60 ${className}`}
    >
      {p.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.logo} alt="" loading="lazy" decoding="async" className="h-12 w-auto max-w-[85%] object-contain" />
      ) : (
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-500/10 text-brand-500">
          <Play size={22} />
        </span>
      )}
      <div>
        <div className="font-semibold">{p.name}</div>
        {p.price && <div className="text-sm text-brand-600 dark:text-brand-300">{p.price}</div>}
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white transition group-hover:bg-brand-700">
        <MessageCircle size={14} /> {t.platforms.orderShort}
      </span>
    </a>
  );
}

/** Rejilla de plataformas (en /servicios, dentro de la categoría Streaming). */
export async function PlatformGrid({ platforms, whatsapp }: { platforms: Platform[]; whatsapp?: string }) {
  if (!platforms.length) return null;
  const t = await getT();
  return (
    <ul className="grid grid-cols-2 gap-4 xl:grid-cols-3">
      {platforms.map((p) => (
        <li key={p.id}>
          <PlatformCard p={p} t={t} whatsapp={whatsapp} className="h-full min-h-44 p-5" />
        </li>
      ))}
    </ul>
  );
}

/**
 * Carrusel continuo de plataformas de la home, solo con CSS (sin librería de
 * carrusel). Se detiene al pasar el ratón o al enfocar una tarjeta; con
 * movimiento reducido se convierte en una fila desplazable.
 */
export default async function Platforms({ platforms, whatsapp }: { platforms: Platform[]; whatsapp?: string }) {
  if (!platforms.length) return null;
  const t = await getT();

  const card = (p: Platform, copy: boolean) => (
    <li key={`${p.id}-${copy ? 'b' : 'a'}`} aria-hidden={copy || undefined} className={copy ? 'marquee-copy' : undefined}>
      <PlatformCard p={p} t={t} whatsapp={whatsapp} hidden={copy} className="h-48 w-56 sm:w-64" />
    </li>
  );

  return (
    <section id="plataformas" className="scroll-mt-24 py-16 sm:py-20">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">{t.platforms.eyebrow}</span>
          <h2 className="section-title mt-4">{t.platforms.title}</h2>
          <p className="mt-4 text-slate-600 dark:text-slate-300">{t.platforms.lead}</p>
        </div>
      </div>

      <div className="marquee group relative mt-12 overflow-hidden py-2">
        <ul
          className="marquee-track flex w-max animate-marquee gap-4 px-2 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
          style={{ animationDuration: `${Math.max(platforms.length, 4) * 5}s` }}
        >
          {platforms.map((p) => card(p, false))}
          {platforms.map((p) => card(p, true))}
        </ul>
      </div>
    </section>
  );
}
