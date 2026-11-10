'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/utils';

/** Alterna entre modo claro y oscuro, persistiendo la preferencia. */
/** `onDark`: versión clara para ir sobre un fondo oscuro (cabecera sobre la portada). */
export default function ThemeToggle({ onDark = false }: { onDark?: boolean }) {
  const [dark, setDark] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const stored = localStorage.getItem('theme');
    const prefers = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = stored ? stored === 'dark' : prefers;
    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  return (
    <button
      onClick={toggle}
      aria-label={t.common.toggleTheme}
      className={cn(
        'grid h-10 w-10 place-items-center rounded-lg border transition',
        onDark
          ? 'border-white/20 text-slate-200 hover:bg-white/10 hover:text-white'
          : 'border-slate-200 text-slate-600 hover:bg-white dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10'
      )}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
