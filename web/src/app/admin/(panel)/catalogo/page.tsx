'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Eye, EyeOff, Layers, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { api } from '@/lib/admin/client';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { Skeleton } from '@/components/admin/Skeleton';
import { useToast } from '@/components/admin/Toast';
import { matchesSearch } from '@/lib/order';
import { cn } from '@/lib/utils';

type Kind = 'platforms' | 'licenses' | 'combos' | 'services';

interface Row {
  kind: Kind;
  id: number;
  name: string;
  slug: string;
  image?: string | null;
  price?: string | null;
  section: string;
  featured: boolean;
  active: boolean;
}

const SECTIONS: { key: string; label: string }[] = [
  { key: 'cine', label: 'Cine, series y streaming' },
  { key: 'combos', label: 'Combos de streaming' },
  { key: 'deportes', label: 'Deportes y acción en vivo' },
  { key: 'musica', label: 'Música y streaming premium' },
  { key: 'ia', label: 'Inteligencia artificial y herramientas' },
  { key: 'gaming', label: 'Gaming y aprendizaje' },
  { key: 'software', label: 'Licencias oficiales y software' },
  { key: 'services', label: 'Tarjetas de servicios (página Servicios)' },
];

const KIND_LABEL: Record<Kind, string> = {
  platforms: 'Plataforma',
  licenses: 'Licencia',
  combos: 'Combo',
  services: 'Servicio',
};

const VALID = ['cine', 'deportes', 'musica', 'ia', 'gaming', 'software'];

/** Dirección pública de la ficha (los servicios no tienen ficha propia). */
const publicPath = (r: Row) =>
  r.kind === 'combos' ? `/catalogo/combos/${r.slug}` : r.kind === 'services' ? '/servicios' : `/catalogo/${r.slug}`;

/**
 * Todo el catálogo en una pantalla: destacar, ocultar, editar o borrar cada
 * app, combo o servicio sin entrar módulo por módulo.
 */
export default function CatalogManagerPage() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState('');
  const [show, setShow] = useState<'all' | 'featured' | 'hidden'>('all');
  const [busy, setBusy] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, l, c, s] = await Promise.all(
        (['platforms', 'licenses', 'combos', 'services'] as Kind[]).map((k) => api.list(k, { perPage: 100, sortBy: 'order', sortDir: 'asc' }))
      );
      setRows([
        ...p.data.map((r: any): Row => ({ kind: 'platforms', id: r.id, name: r.name, slug: r.slug, image: r.logo, price: r.price, section: VALID.includes(r.section) ? r.section : 'cine', featured: r.featured, active: r.active })),
        ...l.data.map((r: any): Row => ({ kind: 'licenses', id: r.id, name: r.name, slug: r.slug, image: r.image, price: r.price, section: VALID.includes(r.section) ? r.section : 'software', featured: r.featured, active: r.active })),
        ...c.data.map((r: any): Row => ({ kind: 'combos', id: r.id, name: r.name, slug: r.slug, image: null, price: r.price, section: 'combos', featured: r.featured, active: r.active })),
        ...s.data.map((r: any): Row => ({ kind: 'services', id: r.id, name: r.title, slug: r.slug, image: r.image, price: r.price, section: 'services', featured: r.featured, active: r.active })),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar el catálogo.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () =>
      (rows ?? []).filter(
        (r) =>
          matchesSearch(q, r.name, KIND_LABEL[r.kind]) &&
          (show === 'all' || (show === 'featured' ? r.featured : !r.active))
      ),
    [rows, q, show]
  );

  const key = (r: Row) => `${r.kind}-${r.id}`;
  const patch = (r: Row, change: Partial<Row>) =>
    setRows((all) => all?.map((x) => (key(x) === key(r) ? { ...x, ...change } : x)) ?? null);

  const act = async (r: Row, action: 'feature' | 'toggle') => {
    setBusy(key(r));
    try {
      if (action === 'feature') {
        await api.feature(r.kind, r.id);
        patch(r, { featured: !r.featured });
        toast.success(r.featured ? `${r.name} ya no está destacado.` : `${r.name} ahora sale destacado.`);
      } else {
        await api.toggle(r.kind, r.id);
        patch(r, { active: !r.active });
        toast.success(r.active ? `${r.name} está oculto en el sitio.` : `${r.name} vuelve a verse en el sitio.`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusy(key(toDelete));
    try {
      await api.remove(toDelete.kind, toDelete.id);
      setRows((all) => all?.filter((x) => key(x) !== key(toDelete)) ?? null);
      toast.success(`${toDelete.name} se borró.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo borrar.');
    } finally {
      setBusy(null);
      setToDelete(null);
    }
  };

  const count = (f: (r: Row) => boolean) => (rows ?? []).filter(f).length;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Gestionar catálogo</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Destaca, oculta, edita o borra cualquier app, combo o servicio. Lo destacado sale primero en su
            sección con una estrella; lo oculto deja de verse en el sitio pero no se borra.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/platforms?new=1" className="btn-primary !px-4 !py-2.5">
            <Plus size={16} /> Nueva plataforma
          </Link>
          <Link href="/admin/licenses?new=1" className="btn-ghost !px-4 !py-2.5">
            <Plus size={16} /> Nueva licencia
          </Link>
          <Link href="/admin/combos?new=1" className="btn-ghost !px-4 !py-2.5">
            <Layers size={16} /> Nuevo combo
          </Link>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre…"
            aria-label="Buscar en el catálogo"
            className="field pl-9"
          />
        </div>
        <div role="tablist" aria-label="Mostrar" className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/[0.02]">
          {(
            [
              ['all', `Todo (${count(() => true)})`],
              ['featured', `Destacados (${count((r) => r.featured)})`],
              ['hidden', `Ocultos (${count((r) => !r.active)})`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={show === value}
              onClick={() => setShow(value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                show === value ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10">{error}</div>}

      {!rows ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-white/15">
          No hay nada que coincida.
        </p>
      ) : (
        <div className="space-y-8">
          {SECTIONS.map((s) => {
            const items = visible.filter((r) => r.section === s.key);
            if (!items.length) return null;
            return (
              <section key={s.key}>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
                  {s.label} <span className="font-normal normal-case tracking-normal">· {items.length}</span>
                </h2>
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-white/[0.02]">
                  {items.map((r) => (
                    <li key={key(r)} className={cn('flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap', !r.active && 'bg-slate-50 dark:bg-white/[0.02]')}>
                      <span className={cn('grid h-10 w-[72px] shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 dark:bg-white/10', !r.active && 'opacity-40')}>
                        {r.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.image} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Layers size={18} className="text-slate-400" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn('truncate font-medium', !r.active && 'text-slate-400 line-through decoration-slate-300')}>{r.name}</span>
                          {r.featured && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                              <Star size={11} fill="currentColor" /> Destacado
                            </span>
                          )}
                          {!r.active && (
                            <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">Oculto</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {KIND_LABEL[r.kind]}
                          {r.price ? ` · ${r.price}` : ' · sin precio'}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <IconButton
                          label={r.featured ? 'Quitar de destacados' : 'Destacar'}
                          onClick={() => act(r, 'feature')}
                          disabled={busy === key(r)}
                          active={r.featured}
                        >
                          <Star size={17} fill={r.featured ? 'currentColor' : 'none'} />
                        </IconButton>
                        <IconButton label={r.active ? 'Ocultar en el sitio' : 'Mostrar en el sitio'} onClick={() => act(r, 'toggle')} disabled={busy === key(r)}>
                          {r.active ? <Eye size={17} /> : <EyeOff size={17} />}
                        </IconButton>
                        <Link
                          href={`/admin/${r.kind}?edit=${r.id}`}
                          title="Editar"
                          aria-label={`Editar ${r.name}`}
                          className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Pencil size={17} />
                        </Link>
                        <a
                          href={publicPath(r)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Ver en el sitio"
                          aria-label={`Ver ${r.name} en el sitio`}
                          className={cn(
                            'grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white',
                            !r.active && 'pointer-events-none opacity-30'
                          )}
                        >
                          <ExternalLink size={17} />
                        </a>
                        <IconButton label={`Borrar ${r.name}`} onClick={() => setToDelete(r)} disabled={busy === key(r)} danger>
                          <Trash2 size={17} />
                        </IconButton>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`¿Borrar ${toDelete?.name ?? ''}?`}
        message="Se borra del catálogo para siempre. Si solo quieres que no se vea, usa el botón del ojo para ocultarlo."
        confirmLabel="Borrar"
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
        loading={Boolean(toDelete && busy === key(toDelete))}
      />
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  active,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'grid h-9 w-9 place-items-center rounded-lg transition disabled:opacity-40',
        danger
          ? 'text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10'
          : active
            ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white'
      )}
    >
      {children}
    </button>
  );
}
