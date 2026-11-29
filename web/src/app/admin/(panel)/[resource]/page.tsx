'use client';

import { use } from 'react';
import { notFound } from 'next/navigation';
import { getResourceDef } from '@/lib/admin/resources';
import ResourceManager from '@/components/admin/ResourceManager';
import { useAuth } from '@/lib/admin/auth';

/**
 * Página genérica que renderiza el gestor CRUD para cualquier módulo
 * registrado en RESOURCES (servicios, licencias, plataformas, etc.).
 */
export default function ResourcePage({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = use(params);
  const def = getResourceDef(resource);
  const { user } = useAuth();
  if (!def) notFound();
  if (def.adminOnly && user?.role !== 'ADMIN') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-300">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">{def.label}</h1>
        <p className="mt-2">Esta sección es solo para el administrador.</p>
      </div>
    );
  }
  return <ResourceManager def={def} />;
}
