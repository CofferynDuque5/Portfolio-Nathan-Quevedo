import { MessageSquare, CreditCard, Download, HeadphonesIcon } from 'lucide-react';
import Reveal from '@/components/Reveal';
import { getT } from '@/i18n';

const ICONS = [MessageSquare, CreditCard, Download, HeadphonesIcon];

export default async function Process({ title }: { title: string }) {
  const t = (await getT()).process;
  const steps = t.steps.map((st, i) => ({ ...st, icon: ICONS[i] ?? MessageSquare }));
  return (
    <section id="proceso" className="py-16 sm:py-20">
      <div className="container-x">
        <div className="max-w-2xl">
          <span className="eyebrow">{t.eyebrow}</span>
          <h2 className="section-title mt-4">{title}</h2>
        </div>

        <div className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.08}>
              <div className="relative border-t-2 border-ink pt-5 dark:border-white/40">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-brand-600 dark:text-brand-300">{t.step(i + 1)}</span>
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-ink text-signal dark:bg-white/10">
                    <s.icon size={20} />
                  </span>
                </div>
                <h3 className="mt-3 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
