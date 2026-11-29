import { API_URL } from '@/lib/api';

/**
 * La sesión del panel vive en una cookie httpOnly que pone la API al iniciar
 * sesión: el código de la página no puede leerla (ni un script inyectado).
 * Antes el token se guardaba en localStorage; se borra si quedó de entonces.
 */
const LEGACY_TOKEN_KEY = 'nq_admin_token';

/** Cabecera que la API exige, junto con la cookie, en todo lo que cambia datos. */
const PANEL_HEADERS = { 'X-Requested-With': 'nq-admin' };

export function forgetLegacyToken() {
  try {
    if (typeof window !== 'undefined') localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    /* almacenamiento bloqueado: no hay nada que borrar */
  }
}

export interface AnalyticsRow {
  label: string | null;
  value: number;
}

export interface AnalyticsSummary {
  days: number;
  totals: {
    pageviews: number;
    visitors: number;
    sessions: number;
    whatsappClicks: number;
    contactSubmits: number;
    conversionRate: number;
  };
  series: { date: string; pageviews: number; visitors: number }[];
  pages: AnalyticsRow[];
  sources: AnalyticsRow[];
  devices: AnalyticsRow[];
  browsers: AnalyticsRow[];
  /** Fichas del catálogo más vistas (slug), en visitas. */
  itemViews: AnalyticsRow[];
  /** Apps más pedidas por WhatsApp (nombre), en clics. */
  itemOrders: AnalyticsRow[];
  searches: AnalyticsRow[];
  /** Búsquedas sin resultado: lo que te piden y no tienes. */
  emptySearches: AnalyticsRow[];
  /** Visitas por hora del día (UTC), 24 valores. */
  hours: number[];
}

/** Campos traducibles de un registro y sus valores guardados. */
export interface TranslationData {
  fields: string[];
  values: Record<string, string>;
}

interface ListParams {
  page?: number;
  perPage?: number;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  /** Filtros exactos admitidos por el recurso (ej: status=DRAFT). */
  [filter: string]: string | number | undefined;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...PANEL_HEADERS,
      ...(options.headers || {}),
    },
  });
  // Un 401 al iniciar sesión es "credenciales incorrectas", no una sesión caducada:
  // se deja pasar para mostrar el mensaje real de la API.
  if (res.status === 401 && path !== '/auth/login' && path !== '/auth/me') {
    if (typeof window !== 'undefined' && !window.location.pathname.endsWith('/login')) {
      window.location.href = '/admin/login';
    }
    throw new Error('Sesión expirada.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error || 'Error en la petición.');
  return data as T;
}

export const api = {
  // --- Auth ---
  login: (email: string, password: string) =>
    request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<{ user: any }>('/auth/me'),
  logout: () => request<{ success: boolean }>('/auth/logout', { method: 'POST' }),
  stats: () =>
    request<{
      counts: Record<string, number>;
      activity: { type: string; name: string; at: string; resource: string }[];
      recentMessages: { id: number; name: string; subject?: string | null; message: string; read: boolean; createdAt: string }[];
    }>('/admin/stats'),
  analytics: (days: number) => request<AnalyticsSummary>(`/admin/analytics?days=${days}`),
  notifications: {
    status: () =>
      request<{ enabled: true; to: string; host: string; port: number } | { enabled: false }>('/admin/notifications'),
    test: () => request<{ ok: true; to: string }>('/admin/notifications/test', { method: 'POST' }),
  },
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  // --- CRUD genérico ---
  list: <T = any>(resource: string, params: ListParams = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
    return request<{ data: T[]; meta: { total: number; page: number; perPage: number; totalPages: number } }>(
      `/admin/${resource}?${q.toString()}`
    );
  },
  get: <T = any>(resource: string, id: number) => request<{ data: T }>(`/admin/${resource}/${id}`),
  create: <T = any>(resource: string, body: any) =>
    request<{ data: T }>(`/admin/${resource}`, { method: 'POST', body: JSON.stringify(body) }),
  update: <T = any>(resource: string, id: number, body: any) =>
    request<{ data: T }>(`/admin/${resource}/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  toggle: (resource: string, id: number) =>
    request(`/admin/${resource}/${id}/toggle`, { method: 'PATCH' }),
  feature: (resource: string, id: number) =>
    request(`/admin/${resource}/${id}/feature`, { method: 'PATCH' }),
  publish: <T = any>(resource: string, id: number, published: boolean) =>
    request<{ data: T }>(`/admin/${resource}/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ published }),
    }),
  remove: (resource: string, id: number) =>
    request<{ success: boolean }>(`/admin/${resource}/${id}`, { method: 'DELETE' }),

  // --- Traducciones del contenido ---
  translations: {
    get: (resource: string, id: number, locale: string) =>
      request<TranslationData>(`/admin/translations/${resource}/${id}?locale=${locale}`),
    save: (resource: string, id: number, locale: string, values: Record<string, string>) =>
      request<TranslationData>(`/admin/translations/${resource}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ locale, values }),
      }),
  },

  // --- Media ---
  upload: async (files: FileList | File[], folder = 'general') => {
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('files', f));
    fd.append('folder', folder);
    const res = await fetch(`${API_URL}/api/admin/upload`, {
      method: 'POST',
      credentials: 'include',
      headers: PANEL_HEADERS,
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any).error || 'Error al subir archivos.');
    return data as { data: any[] };
  },
  deleteMedia: (id: number) =>
    request<{ success: boolean }>(`/admin/media/${id}`, { method: 'DELETE' }),
};
