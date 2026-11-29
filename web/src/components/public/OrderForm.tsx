'use client';

import { useId, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { buildOrderMessage, type OrderLabels } from '@/lib/order';
import { cn, waLink } from '@/lib/utils';

/**
 * "Arma tu pedido": duración, perfiles y una nota opcional. Todo se junta
 * en un mensaje de WhatsApp que dice que viene del catálogo y enlaza la ficha.
 */
export default function OrderForm({
  name,
  intro,
  durations,
  maxProfiles,
  includes,
  whatsapp,
  url,
  labels,
}: {
  name: string;
  /** Primera línea del mensaje ("Hola, vengo del catálogo… Quiero pedir Netflix."). */
  intro: string;
  durations: string[];
  /** 0 = no se eligen perfiles. */
  maxProfiles: number;
  /** Plataformas de un combo. */
  includes?: string[];
  whatsapp?: string;
  url: string;
  labels: OrderLabels & {
    title: string;
    lead: string;
    profileOne: string;
    profileMany: string;
    fullAccount: string;
    noteField: string;
    optional: string;
    notePlaceholder: string;
    preview: string;
    send: string;
  };
}) {
  const id = useId();
  const [duration, setDuration] = useState(durations[0] ?? '');
  const [profiles, setProfiles] = useState(maxProfiles > 0 ? '1' : '');
  const [note, setNote] = useState('');

  const profileOptions = useMemo(() => {
    const opts = Array.from({ length: maxProfiles }, (_, i) => ({
      value: String(i + 1),
      label: i === 0 ? labels.profileOne : labels.profileMany.replace('{n}', String(i + 1)),
    }));
    if (maxProfiles > 0) opts.push({ value: 'full', label: labels.fullAccount });
    return opts;
  }, [maxProfiles, labels]);

  const message = buildOrderMessage({
    intro,
    labels,
    includes,
    duration: durations.length ? duration : null,
    profiles: profileOptions.find((o) => o.value === profiles)?.label ?? null,
    note,
    url,
  });

  const chip = (active: boolean) =>
    cn(
      'rounded-lg border px-3.5 py-2 text-sm font-medium transition',
      active
        ? 'border-signal bg-signal text-ink'
        : 'border-slate-300 text-slate-700 hover:border-slate-500 dark:border-white/15 dark:text-slate-200 dark:hover:border-white/40'
    );

  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 dark:bg-white/[0.04] dark:ring-white/10 sm:p-6">
      <h2 className="font-display text-lg font-semibold">{labels.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{labels.lead}</p>

      {durations.length > 0 && (
        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">{labels.duration}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {durations.map((d) => (
              <button key={d} type="button" aria-pressed={duration === d} onClick={() => setDuration(d)} className={chip(duration === d)}>
                {d}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {profileOptions.length > 0 && (
        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">{labels.profiles}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {profileOptions.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={profiles === o.value}
                onClick={() => setProfiles(o.value)}
                className={chip(profiles === o.value)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-5">
        <label htmlFor={`${id}-note`} className="text-sm font-semibold">
          {labels.noteField} <span className="font-normal text-slate-600 dark:text-slate-400">({labels.optional})</span>
        </label>
        <input
          id={`${id}-note`}
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          placeholder={labels.notePlaceholder}
          className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-transparent px-3 text-base outline-none focus:border-signal dark:border-white/15"
        />
      </div>

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">{labels.preview}</p>
        <p className="mt-2 whitespace-pre-line break-words rounded-xl bg-[#e7f8ee] p-4 text-sm leading-relaxed text-[#11331f] dark:bg-[#12301f] dark:text-[#d9f5e3]">
          {message}
        </p>
      </div>

      <a
        href={waLink(whatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        data-track-label={name}
        className="btn-primary mt-5 w-full justify-center"
      >
        <MessageCircle size={18} /> {labels.send}
      </a>
    </div>
  );
}
