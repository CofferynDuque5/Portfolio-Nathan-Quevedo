'use client';

import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { waLink } from '@/lib/utils';
import { useI18n } from '@/i18n/client';

/**
 * Botón flotante de WhatsApp: aparece al hacer scroll y se aparta cuando
 * ya hay otro botón de WhatsApp en pantalla (tarjetas, plataformas…), para
 * no tapar ese botón ni el texto que lo rodea.
 */
export default function FloatingWhatsApp({ phone }: { phone?: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [otherInView, setOtherInView] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 500);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const inView = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) inView.add(e.target);
        else inView.delete(e.target);
      }
      setOtherInView(inView.size > 0);
    });
    document
      .querySelectorAll('a[href^="https://wa.me/"]:not([data-floating-whatsapp])')
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  if (!phone) return null;
  const visible = scrolled && !otherInView;

  return (
    <a
      href={waLink(phone, t.whatsapp.default)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.common.whatsappAria}
      data-floating-whatsapp
      aria-hidden={!visible || undefined}
      tabIndex={visible ? undefined : -1}
      className={`fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-all duration-300 hover:scale-110 hover:shadow-xl sm:bottom-6 sm:right-6 sm:h-14 sm:w-14 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#25D366] opacity-30" />
      <MessageCircle size={24} className="relative" />
    </a>
  );
}
