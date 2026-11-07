'use client';

import { MessageCircle } from 'lucide-react';
import { waLink } from '@/lib/utils';
import { useI18n } from '@/i18n/client';

/** Bloque de llamado a la acción para pedir cotización (WhatsApp o formulario). */
export default function QuoteCTA({
  title,
  text,
  whatsapp,
  message,
  className = 'container-x mt-20 sm:mt-28',
}: {
  title?: string;
  text?: string;
  whatsapp?: string;
  message?: string;
  className?: string;
}) {
  const { t, href } = useI18n();
  return (
    <section className={className}>
      <div className="bg-scan relative overflow-hidden rounded-[1.75rem] bg-ink px-6 py-14 text-white ring-1 ring-white/10 sm:px-14 sm:py-20">
        <div className="relative max-w-2xl">
          <h2 className="text-2xl font-semibold leading-tight sm:text-4xl">{title ?? t.cta.title}</h2>
          <p className="mt-4 text-lg text-slate-300">{text ?? t.cta.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={waLink(whatsapp, message ?? t.whatsapp.quote)} target="_blank" rel="noopener noreferrer" className="btn-primary">
              <MessageCircle size={16} /> {t.common.quoteWhatsapp}
            </a>
            <a href={href('/contacto')} className="btn border border-white/25 text-white hover:border-white/60 hover:bg-white/5">
              {t.common.writeMessage}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
