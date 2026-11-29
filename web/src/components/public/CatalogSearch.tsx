'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Play, Search, X } from 'lucide-react';
import { matchesSearch } from '@/lib/order';
import { track } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { tileSrcSet } from '@/lib/tileImage';

export interface SearchItem {
  key: string;
  name: string;
  image: string | null;
  price: string | null;
  /** Sección donde está (se busca también por ella). */
  section: string;
  /** Texto extra para buscar (descripción, plataformas de un combo). */
  keywords: string;
  href: string;
  orderHref: string;
}

/**
 * Buscador del catálogo. Mientras hay texto, oculta las secciones
 * (`targetId`) y muestra solo lo que coincide; sin resultados, ofrece
 * preguntar por WhatsApp. Las búsquedas se cuentan (con consentimiento)
 * para ver en el panel qué se busca y qué falta.
 */
export default function CatalogSearch({
  items,
  dark,
  whatsappAsk,
  labels,
  targetId,
}: {
  items: SearchItem[];
  dark: boolean;
  /** Enlace de WhatsApp con "__Q__" donde va lo buscado. */
  whatsappAsk: string;
  labels: {
    label: string;
    placeholder: string;
    one: string;
    many: string;
    empty: string;
    emptyHint: string;
    ask: string;
    clear: string;
    orderShort: string;
  };
  targetId: string;
}) {
  const [q, setQ] = useState('');
  const query = q.trim();
  const results = useMemo(
    () => (query ? items.filter((i) => matchesSearch(query, i.name, i.section, i.keywords)) : []),
    [items, query]
  );

  // Oculta las secciones mientras se busca.
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (el) el.hidden = Boolean(query);
  }, [query, targetId]);

  // Cuenta la búsqueda cuando el visitante deja de escribir.
  const lastSent = useRef('');
  useEffect(() => {
    if (query.length < 2) return;
    const id = window.setTimeout(() => {
      const key = query.toLowerCase();
      if (lastSent.current === key) return;
      lastSent.current = key;
      track(results.length ? 'search' : 'search_empty', undefined, query);
    }, 1200);
    return () => window.clearTimeout(id);
  }, [query, results.length]);

  const count = results.length === 1 ? labels.one : labels.many.replace('{n}', String(results.length));

  return (
    <div className="mt-8">
      <div role="search" className="relative max-w-xl">
        <label htmlFor={`${targetId}-q`} className="sr-only">
          {labels.label}
        </label>
        <Search
          size={18}
          aria-hidden
          className={cn('pointer-events-none absolute left-4 top-1/2 -translate-y-1/2', dark ? 'text-slate-400' : 'text-slate-500')}
        />
        <input
          id={`${targetId}-q`}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setQ('')}
          placeholder={labels.placeholder}
          autoComplete="off"
          enterKeyHint="search"
          className={cn(
            'h-12 w-full rounded-xl border pl-11 pr-11 text-base outline-none transition [&::-webkit-search-cancel-button]:hidden',
            dark
              ? 'border-white/15 bg-white/[0.06] text-white placeholder:text-slate-400 focus:border-signal'
              : 'border-slate-300 bg-white text-ink placeholder:text-slate-400 focus:border-signal dark:border-white/15 dark:bg-white/[0.06] dark:text-white'
          )}
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ('')}
            aria-label={labels.clear}
            className={cn(
              'absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg',
              dark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'
            )}
          >
            <X size={18} />
          </button>
        )}
      </div>

      {query && (
        <div className="mt-8" aria-live="polite">
          {results.length > 0 ? (
            <>
              <p className={cn('text-sm', dark ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400')}>{count}</p>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {results.map((i) => (
                  <li key={i.key}>
                    <a href={i.href} className="tile block transition hover:-translate-y-0.5">
                      {i.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.image} {...tileSrcSet(i.image, '(min-width: 640px) 200px, 45vw')} alt="" width={640} height={360} loading="lazy" decoding="async" />
                      ) : (
                        <span className="grid h-full place-items-center bg-ink-soft text-white">
                          <Play size={28} />
                        </span>
                      )}
                    </a>
                    <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
                      <a href={i.href} className="min-w-0 hover:underline">
                        <span className={cn('line-clamp-2 text-sm font-semibold leading-snug', dark && 'text-white')}>{i.name}</span>
                        <span className={cn('block text-xs', dark ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400')}>
                          {i.price || i.section}
                        </span>
                      </a>
                      <a
                        href={i.orderHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-track-label={i.name}
                        className={cn(
                          'inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition hover:bg-signal hover:text-ink',
                          dark ? 'bg-white/10 text-white' : 'bg-ink/[0.06] text-ink dark:bg-white/10 dark:text-white'
                        )}
                      >
                        <MessageCircle size={13} /> {labels.orderShort}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div
              className={cn(
                'rounded-2xl border border-dashed p-6',
                dark ? 'border-white/20 text-slate-300' : 'border-slate-300 text-slate-600 dark:border-white/20 dark:text-slate-300'
              )}
            >
              <p className={cn('font-semibold', dark ? 'text-white' : 'text-ink dark:text-white')}>{labels.empty.replace('{q}', query)}</p>
              <p className="mt-1 text-sm">{labels.emptyHint}</p>
              <a
                href={whatsappAsk.replace(encodeURIComponent('__Q__'), encodeURIComponent(query)).replace('__Q__', encodeURIComponent(query))}
                target="_blank"
                rel="noopener noreferrer"
                data-track-label={`busqueda: ${query}`.slice(0, 100)}
                className="btn-primary mt-4 inline-flex"
              >
                <MessageCircle size={16} /> {labels.ask}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
