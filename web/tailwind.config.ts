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
        // Azul cobalto: enlaces, acentos de texto y botones secundarios.
        brand: {
          50: '#eef1fe',
          100: '#dce2fd',
          200: '#b9c5fb',
          300: '#8fa2f7',
          400: '#6079f1',
          500: '#3d5aee',
          600: '#2741d6',
          700: '#1f33ae',
          800: '#1c2d8a',
          900: '#1a2a6e',
        },
        // Azul noche de la "pantalla" y amarillo del marco de selección.
        ink: { DEFAULT: '#0d1333', soft: '#161d45', deep: '#080c24' },
        signal: { DEFAULT: '#ffc83d', soft: '#ffe08a', deep: '#e9a800' },
        paper: '#f4f5f9',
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
        soft: '0 1px 0 rgba(13, 19, 51, 0.04)',
        glow: '0 10px 30px -12px rgba(233, 168, 0, 0.55)',
        screen: '0 40px 80px -30px rgba(13, 19, 51, 0.55)',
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
