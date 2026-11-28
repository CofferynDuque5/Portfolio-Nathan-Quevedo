import { ShieldCheck, Clock, Sparkles, Users } from 'lucide-react';
import Reveal from '@/components/Reveal';
import { getT } from '@/i18n';

/**
 * Cifras destacadas. El valor se edita en el panel (Configuración general,
 * claves stat*); si se deja vacío, esa cifra no se muestra.
 */
const STATS = [
  { key: 'statClients', icon: Users, fallback: '+2000' },
  { key: 'statOriginal', icon: ShieldCheck, fallback: '100%' },
  { key: 'statSupport', icon: Clock, fallback: '24/7' },
  { key: 'statProducts', icon: Sparkles, fallback: '+50' },
] as const;

export default async function About({
  title,
  text,
  settings = {},
}: {
  title: string;
  text: string;
  settings?: Record<string, string>;
}) {
  const t = (await getT()).about;
  const stats = STATS.map((st) => ({ ...st, label: t.stats[st.key], value: settings[st.key] ?? st.fallback })).filter((st) => st.value.trim());

  return (
    <section id="sobre" className="py-16 sm:py-20">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <span className="eyebrow">{t.eyebrow}</span>
          <h2 className="section-title mt-4">{title}</h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
          <p className="mt-4 text-slate-600 dark:text-slate-400">
            {t.commitment}
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.25rem] bg-slate-200 ring-1 ring-slate-200 dark:bg-white/10 dark:ring-white/10">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col bg-white p-6 dark:bg-ink">
                <dt className="order-2 mt-1.5 text-sm text-slate-600 dark:text-slate-400">{s.label}</dt>
                <dd className="order-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                  <s.icon aria-hidden="true" className="mb-4 block text-brand-600 dark:text-brand-300" size={22} />
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
