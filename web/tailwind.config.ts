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
        // Paleta "Carbón y naranja", sobria:
        // azul acero (brand): enlaces, iconos y rótulos;
        brand: {
          50: '#eef3f9',
          100: '#d9e4f1',
          200: '#b3c8e2',
          300: '#86a7cf',
          400: '#5a85ba',
          500: '#3a6aa5',
          600: '#2c568c',
          700: '#244673',
          800: '#1f3a5e',
          900: '#1b3150',
        },
        // carbón (ink): la "pantalla", el pie y los paneles oscuros;
        ink: { DEFAULT: '#16191e', soft: '#22262d', deep: '#0c0e11' },
        // naranja (signal): botones principales, marco de selección y puntos;
        // deep: naranja oscuro para TEXTO sobre fondo claro (contraste 4,7:1, WCAG AA).
        signal: { DEFAULT: '#ff7a1a', soft: '#ff9d57', deep: '#b84a08' },
        // acero claro: detalles sobre fondo oscuro (iconos, precios);
        steel: { DEFAULT: '#a9bdd6', soft: '#d3deeb', deep: '#6f8aab' },
        // gris claro: fondo de la página.
        paper: '#f2f3f5',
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
        soft: '0 1px 0 rgba(22, 25, 30, 0.04)',
        glow: '0 10px 30px -12px rgba(224, 96, 10, 0.5)',
        screen: '0 40px 80px -30px rgba(12, 14, 17, 0.55)',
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
