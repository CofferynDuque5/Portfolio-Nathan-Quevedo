import { ImageResponse } from 'next/og';
import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';

export const runtime = 'nodejs';
const size = { width: 1200, height: 630 };

/**
 * Imagen Open Graph generada dinámicamente (compartir en redes / WhatsApp).
 * GET /og?lang=en devuelve la versión en ese idioma.
 */
export function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get('lang');
  const t = getDictionary(isLocale(lang) ? lang : DEFAULT_LOCALE).pages.home;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #0c0e11 0%, #16191e 60%, #3a2414 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 40 }}>
          <svg width="84" height="84" viewBox="0 0 40 40">
            <rect width="40" height="40" rx="11" fill="#16191e" />
            <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="10.25" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.5" />
            <rect x="10" y="10" width="5" height="20" rx="1.5" fill="#ffffff" />
            <rect x="25" y="10" width="5" height="20" rx="1.5" fill="#ffffff" />
            <path d="M10 11.5C10 10.67 10.67 10 11.5 10h2.6c.5 0 .96.25 1.24.66L29.6 28.2c.62.92-.04 1.8-1.1 1.8h-2.6c-.5 0-.96-.25-1.24-.66L10.4 12.6c-.26-.32-.4-.7-.4-1.1z" fill="#ff7a1a" />
            <circle cx="32.5" cy="7.5" r="2.5" fill="#ff7a1a" />
          </svg>
          <div style={{ fontSize: 34, fontWeight: 600, opacity: 0.9 }}>Nathan Quevedo</div>
        </div>
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1, maxWidth: 900 }}>
          {t.ogTitle}
        </div>
        <div style={{ fontSize: 34, marginTop: 30, opacity: 0.8, maxWidth: 900 }}>
          {t.ogSubtitle}
        </div>
      </div>
    ),
    {
      ...size,
      headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
    }
  );
}
