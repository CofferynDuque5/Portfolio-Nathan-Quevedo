import { Logo } from '@/lib/types';
import { getT } from '@/i18n';

/** Franja de marcas (módulo Logos del panel): baldosas pequeñas en movimiento lento. */
export default async function LogosMarquee({ logos }: { logos: Logo[] }) {
  if (!logos.length) return null;
  const t = await getT();
  const row = [...logos, ...logos]; // duplicado para el bucle continuo

  return (
    <section className="border-y border-slate-200 bg-white py-8 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="container-x">
        <h2 className="mb-5 font-sans text-sm font-semibold text-slate-600 dark:text-slate-400">{t.logos.title}</h2>
      </div>
      <div className="marquee group relative overflow-hidden">
        <ul
          className="marquee-track flex w-max animate-marquee items-center gap-3 px-3 group-hover:[animation-play-state:paused]"
          style={{ animationDuration: `${Math.max(logos.length, 6) * 4}s` }}
        >
          {row.map((l, i) => {
            const copy = i >= logos.length;
            return (
              <li key={`${l.id}-${i}`} aria-hidden={copy || undefined} className={copy ? 'marquee-copy' : undefined}>
                {l.image && !l.image.includes('placeholder') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={l.image}
                    alt={copy ? '' : l.name}
                    width={640}
                    height={360}
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-auto rounded-lg object-cover ring-1 ring-ink/10 sm:h-14 dark:ring-white/10"
                  />
                ) : (
                  <span className="grid h-12 place-items-center rounded-lg bg-ink px-5 text-sm font-semibold text-white sm:h-14">{l.name}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
