import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Paleta "Atardecer" (5 colores):
        // violeta (brand): enlaces, iconos y acentos de texto;
        brand: {
          50: '#f3efff',
          100: '#e7deff',
          200: '#d1c1ff',
          300: '#b39aff',
          400: '#9570ff',
          500: '#7c4dff',
          600: '#6a35f0',
          700: '#5726cc',
          800: '#4721a5',
          900: '#3b1e84',
        },
        // morado noche (ink): la "pantalla", el pie y los paneles oscuros;
        ink: { DEFAULT: '#1b1035', soft: '#2a1a4d', deep: '#100a22' },
        // coral (signal): botones principales y marco de selección;
        signal: { DEFAULT: '#ff5d73', soft: '#ff8f9f', deep: '#e8435a' },
        // menta: detalles sobre fondo oscuro (puntos, iconos, precios);
        mint: { DEFAULT: '#34e0b4', soft: '#a7f3df', deep: '#0f9f7c' },
        // arena: fondo claro de la página.
        paper: '#fbf6ef',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        soft: '0 1px 0 rgba(27, 16, 53, 0.04)',
        glow: '0 10px 30px -12px rgba(232, 67, 90, 0.6)',
        screen: '0 40px 80px -30px rgba(59, 30, 132, 0.6)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Solo movimiento, sin opacidad: el título se pinta desde el primer
        // instante (no retrasa el "Largest Contentful Paint").
        rise: {
          '0%': { transform: 'translateY(14px)' },
          '100%': { transform: 'translateY(0)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        // Marco de selección que recorre las baldosas de la pantalla del inicio.
        focus: {
          '0%, 100%': { opacity: '0' },
          '1.5%, 9.5%': { opacity: '1' },
          '11%': { opacity: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s ease-out forwards',
        // Con retardo: oculto hasta que empieza (fill-mode both).
        'fade-in-up': 'fade-up 0.6s ease-out both',
        rise: 'rise 0.6s ease-out both',
        marquee: 'marquee 30s linear infinite',
        focus: 'focus 18s linear infinite both',
      },
    },
  },
  plugins: [],
};

export default config;
