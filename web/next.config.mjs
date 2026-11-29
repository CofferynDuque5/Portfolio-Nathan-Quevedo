/** @type {import('next').NextConfig} */
const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
const isExternalApi = /^https?:\/\//.test(apiUrl);
const isDev = process.env.NODE_ENV !== 'production';

/**
 * Política de seguridad de contenido (CSP) del sitio y del panel.
 * - Scripts y estilos solo del propio dominio ('unsafe-inline' lo exige Next.js
 *   para sus scripts de arranque; 'unsafe-eval' solo en desarrollo).
 * - Imágenes del propio dominio, data:/blob: y cualquier https (logos o portadas
 *   que se pongan con una URL externa desde el panel).
 * - Ningún plugin (<object>), y el sitio no se puede incrustar en otro dominio.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isExternalApi ? ` ${new URL(apiUrl).origin}` : ''}`,
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    // El sitio no usa next/image con URLs externas: sin dominios remotos
    // permitidos, /_next/image no puede usarse como proxy de imágenes ajenas.
    remotePatterns: [],
  },
  // Solo en modo "dos procesos" (API en otro dominio/puerto) redirigimos
  // /uploads a la API. En modo "un solo proceso" Express ya sirve /uploads
  // en el mismo dominio, así que no hace falta reescritura.
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  async rewrites() {
    if (!isExternalApi) return [];
    return [
      {
        source: '/uploads/:path*',
        destination: `${apiUrl}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
