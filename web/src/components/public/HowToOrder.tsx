import { MessageSquare, CreditCard, Download, HeadphonesIcon } from 'lucide-react';
import { getT } from '@/i18n';

const ICONS = [MessageSquare, CreditCard, Download, HeadphonesIcon];

/**
 * Franja "Pedir es así de fácil" bajo la portada del inicio: los cuatro pasos
 * del proceso en una sola fila, para que el visitante sepa qué pasa al pedir.
 */
export default async function HowToOrder() {
  const t = (await getT()).process;
  return (
    <section aria-labelledby="como-pedir" className="border-b border-slate-200 bg-white py-10 sm:py-12 dark:border-white/10 dark:bg-ink">
      <div className="container-x">
        <h2 id="como-pedir" className="text-lg font-semibold sm:text-xl">{t.homeTitle}</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((st, i) => {
            const Icon = ICONS[i] ?? MessageSquare;
            return (
              <li key={st.title} className="flex gap-4">
                <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-signal dark:bg-white/10">
                  <Icon size={20} />
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-signal text-[11px] font-bold text-ink">
                    {i + 1}
                  </span>
                </span>
                <span>
                  <span className="block font-semibold">{st.title}</span>
                  <span className="mt-0.5 block text-sm text-slate-600 dark:text-slate-400">{st.desc}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
