'use client';

/**
 * Página de error del sitio (p. ej. si la base de datos no responde un momento).
 * Responde con estado 500, así los buscadores no dan la página por eliminada.
 */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const en = typeof document !== 'undefined' && document.documentElement.lang === 'en';
  return (
    <main id="contenido" className="container-x grid min-h-[70vh] place-items-center py-24 text-center">
      <div className="max-w-md">
        <p className="font-display text-5xl font-semibold text-signal-deep dark:text-signal">500</p>
        <h1 className="mt-4 text-2xl font-bold">{en ? 'Something went wrong' : 'Algo salió mal'}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {en
            ? 'The catalog is not available right now. Please try again in a few minutes.'
            : 'El catálogo no está disponible en este momento. Intenta de nuevo en unos minutos.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={reset} className="btn-primary">
            {en ? 'Try again' : 'Reintentar'}
          </button>
          <a href={en ? '/en' : '/'} className="btn-ghost">
            {en ? 'Go home' : 'Ir al inicio'}
          </a>
        </div>
      </div>
    </main>
  );
}
