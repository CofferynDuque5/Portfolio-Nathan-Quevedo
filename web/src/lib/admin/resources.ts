/**
 * Definición declarativa de cada módulo del panel.
 * Una sola configuración describe las columnas de la tabla y los campos del
 * formulario, de modo que un componente genérico sirve a los 18 módulos.
 * Añadir una sección nueva = añadir una entrada aquí.
 */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'image'
  | 'select'
  | 'password'
  | 'date'
  | 'relation'
  | 'multirelation';

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[];
  full?: boolean; // ocupa todo el ancho del formulario
  rows?: number; // alto de los textarea
  /** type 'relation': recurso de la API que da las opciones y campo a mostrar. */
  relation?: { resource: string; labelKey: string; imageKey?: string };
}

export interface ColumnDef {
  key: string; // admite rutas con punto, ej: category.name
  label: string;
  type?: 'text' | 'image' | 'boolean' | 'badge' | 'status' | 'date';
  sortable?: boolean; // por defecto true
}

export interface FilterDef {
  param: string;
  options: { value: string; label: string }[];
}

export interface ResourceDef {
  key: string; // nombre del recurso en la API
  label: string; // nombre visible
  singular: string;
  /** El nombre es femenino ("Nueva plataforma", "creada"). */
  feminine?: boolean;
  icon: string; // icono lucide
  group: string; // agrupación en el sidebar
  columns: ColumnDef[];
  fields: FieldDef[];
  hasActive?: boolean;
  searchable?: boolean;
  /** Solo para administradores (los editores no lo ven en el menú). */
  adminOnly?: boolean;
  /** Flujo borrador/publicado: botón publicar/despublicar en cada fila. */
  publishable?: boolean;
  /** Ruta de la vista previa en el panel; se le añade el id del registro. */
  previewPath?: string;
  /** Pestañas de filtro sobre el listado (ej: estado de publicación). */
  filter?: FilterDef;
  /**
   * Tiene traducción al inglés (pestaña "English" al editar). La API decide
   * qué campos; en Configuración general, solo los textos visibles.
   */
  translatable?: boolean;
}

/** Sección del catálogo donde aparece una plataforma o licencia en el sitio. */
const sectionField: FieldDef = {
  name: 'section',
  label: 'Sección del catálogo',
  type: 'select',
  options: [
    { value: '', label: 'Según su tipo (Cine o Licencias)' },
    { value: 'cine', label: 'Cine, series y streaming' },
    { value: 'deportes', label: 'Deportes y acción en vivo' },
    { value: 'musica', label: 'Música y streaming premium' },
    { value: 'ia', label: 'Inteligencia artificial y herramientas' },
    { value: 'gaming', label: 'Gaming y aprendizaje' },
    { value: 'software', label: 'Licencias oficiales y software' },
  ],
};

const orderField: FieldDef = { name: 'order', label: 'Orden', type: 'number', placeholder: '0' };
const featuredField: FieldDef = { name: 'featured', label: 'Destacado (sale primero, con estrella)', type: 'boolean' };
const detailsField: FieldDef = {
  name: 'details',
  label: 'Información ampliada (ficha)',
  type: 'textarea',
  full: true,
  rows: 6,
  help: 'Se muestra en la ficha de la app. Admite Markdown sencillo: **negrita**, listas con "- " y enlaces.',
};
const durationsField: FieldDef = {
  name: 'durations',
  label: 'Duraciones a elegir',
  type: 'text',
  placeholder: '1 mes, 3 meses, 6 meses, 12 meses',
  help: 'Separadas por comas. Vacío = 1, 3, 6 y 12 meses.',
};
const profilesField: FieldDef = {
  name: 'maxProfiles',
  label: 'Perfiles máximos',
  type: 'number',
  placeholder: 'Según la sección',
  help: 'Cuántos perfiles se pueden elegir al pedir. 0 = no se eligen. Vacío = 5 en cine y deportes, 0 en el resto.',
};
const activeField: FieldDef = { name: 'active', label: 'Activo', type: 'boolean' };

export const RESOURCES: Record<string, ResourceDef> = {
  projects: {
    key: 'projects',
    translatable: true,
    label: 'Proyectos',
    singular: 'Proyecto',
    icon: 'FolderKanban',
    group: 'Proyectos y blog',
    searchable: true,
    publishable: true,
    previewPath: '/admin/preview/projects',
    filter: {
      param: 'status',
      options: [
        { value: '', label: 'Todos' },
        { value: 'DRAFT', label: 'Borradores' },
        { value: 'PUBLISHED', label: 'Publicados' },
      ],
    },
    columns: [
      { key: 'coverImage', label: 'Portada', type: 'image', sortable: false },
      { key: 'title', label: 'Título' },
      { key: 'category.name', label: 'Categoría', type: 'badge', sortable: false },
      { key: 'status', label: 'Estado', type: 'status' },
      { key: 'publishedAt', label: 'Publicado', type: 'date' },
      { key: 'updatedAt', label: 'Modificado', type: 'date' },
    ],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, full: true },
      { name: 'slug', label: 'Slug', type: 'text', help: 'URL del proyecto. Si lo dejas vacío se genera desde el título.' },
      { name: 'categoryId', label: 'Categoría', type: 'relation', relation: { resource: 'categories', labelKey: 'name' } },
      { name: 'client', label: 'Cliente', type: 'text' },
      { name: 'year', label: 'Año', type: 'text', placeholder: '2026' },
      { name: 'summary', label: 'Resumen', type: 'textarea', full: true, help: 'Aparece en las tarjetas y como introducción del caso.' },
      { name: 'coverImage', label: 'Imagen de portada', type: 'image', full: true },
      { name: 'challenge', label: 'El reto', type: 'textarea', full: true, rows: 5, help: 'Separa párrafos con una línea en blanco. Empieza una línea con "- " para hacer listas.' },
      { name: 'solution', label: 'La solución', type: 'textarea', full: true, rows: 5 },
      { name: 'results', label: 'Resultados', type: 'textarea', full: true, rows: 5 },
      { name: 'gallery', label: 'Galería', type: 'textarea', full: true, placeholder: '/uploads/projects/imagen-1.webp', help: 'Una URL de imagen por línea (cópialas desde Multimedia).' },
      { name: 'tags', label: 'Etiquetas', type: 'text', full: true, placeholder: 'Streaming, Soporte, Configuración', help: 'Separadas por comas.' },
      { name: 'url', label: 'Enlace al proyecto', type: 'text', full: true, placeholder: 'https://…' },
      { name: 'seoTitle', label: 'Título SEO', type: 'text', full: true, help: 'Opcional. Por defecto se usa el título.' },
      { name: 'seoDescription', label: 'Descripción SEO', type: 'textarea', full: true, help: 'Opcional. Por defecto se usa el resumen.' },
      {
        name: 'status',
        label: 'Estado',
        type: 'select',
        options: [
          { value: 'DRAFT', label: 'Borrador' },
          { value: 'PUBLISHED', label: 'Publicado' },
        ],
      },
      { name: 'publishedAt', label: 'Fecha de publicación', type: 'date', help: 'Se fija sola al publicar si la dejas vacía.' },
      { name: 'featured', label: 'Destacado (aparece primero)', type: 'boolean' },
      orderField,
    ],
  },
  posts: {
    key: 'posts',
    translatable: true,
    label: 'Blog',
    singular: 'Artículo',
    icon: 'Newspaper',
    group: 'Proyectos y blog',
    searchable: true,
    publishable: true,
    previewPath: '/admin/preview/posts',
    filter: {
      param: 'status',
      options: [
        { value: '', label: 'Todos' },
        { value: 'DRAFT', label: 'Borradores' },
        { value: 'PUBLISHED', label: 'Publicados' },
      ],
    },
    columns: [
      { key: 'coverImage', label: 'Portada', type: 'image', sortable: false },
      { key: 'title', label: 'Título' },
      { key: 'category.name', label: 'Categoría', type: 'badge', sortable: false },
      { key: 'status', label: 'Estado', type: 'status' },
      { key: 'publishedAt', label: 'Publicado', type: 'date' },
      { key: 'updatedAt', label: 'Modificado', type: 'date' },
    ],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, full: true },
      { name: 'slug', label: 'Slug', type: 'text', help: 'URL del artículo. Si lo dejas vacío se genera desde el título.' },
      { name: 'categoryId', label: 'Categoría', type: 'relation', relation: { resource: 'categories', labelKey: 'name' } },
      { name: 'excerpt', label: 'Resumen', type: 'textarea', full: true, help: 'Aparece en el listado y bajo el título. Una o dos frases.' },
      { name: 'coverImage', label: 'Imagen de portada', type: 'image', full: true },
      {
        name: 'content',
        label: 'Artículo',
        type: 'textarea',
        full: true,
        rows: 18,
        placeholder: '## Un subtítulo\n\nUn párrafo con **negrita**, *cursiva* y un [enlace](https://…).\n\n- Un punto\n- Otro punto',
        help: 'Formato: ## subtítulo, ### apartado, **negrita**, *cursiva*, [texto](https://enlace), "- " para listas, "1. " para listas numeradas, "> " para citas y ![descripción](/uploads/…) para imágenes. Deja una línea en blanco entre párrafos.',
      },
      { name: 'tags', label: 'Etiquetas', type: 'text', full: true, placeholder: 'Streaming, Seguridad, Guías', help: 'Separadas por comas. Sirven para filtrar el blog.' },
      { name: 'seoTitle', label: 'Título SEO', type: 'text', full: true, help: 'Opcional. Por defecto se usa el título.' },
      { name: 'seoDescription', label: 'Descripción SEO', type: 'textarea', full: true, help: 'Opcional. Por defecto se usa el resumen.' },
      {
        name: 'status',
        label: 'Estado',
        type: 'select',
        options: [
          { value: 'DRAFT', label: 'Borrador' },
          { value: 'PUBLISHED', label: 'Publicado' },
        ],
      },
      { name: 'publishedAt', label: 'Fecha de publicación', type: 'date', help: 'Se fija sola al publicar si la dejas vacía. Con una fecha futura, el artículo aparece ese día.' },
    ],
  },
  heroSlides: {
    key: 'heroSlides',
    translatable: true,
    label: 'Hero',
    singular: 'Slide',
    icon: 'LayoutTemplate',
    group: 'Contenido',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'title', label: 'Título' },
      { key: 'highlight', label: 'Resaltado' },
      { key: 'order', label: 'Orden' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, full: true },
      { name: 'highlight', label: 'Texto resaltado', type: 'text' },
      { name: 'subtitle', label: 'Subtítulo', type: 'textarea', full: true },
      { name: 'ctaText', label: 'Texto del botón', type: 'text' },
      { name: 'ctaLink', label: 'Enlace del botón', type: 'text' },
      { name: 'image', label: 'Imagen', type: 'image', full: true },
      orderField,
      activeField,
    ],
  },
  categories: {
    key: 'categories',
    translatable: true,
    label: 'Categorías',
    singular: 'Categoría',
    feminine: true,
    icon: 'FolderTree',
    group: 'Contenido',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'name', label: 'Nombre' },
      { key: 'slug', label: 'Slug' },
      { key: 'order', label: 'Orden' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'name', label: 'Nombre', type: 'text', required: true },
      { name: 'slug', label: 'Slug', type: 'text', required: true, help: 'URL amigable, ej: streaming' },
      { name: 'icon', label: 'Icono (Lucide)', type: 'text', placeholder: 'Play, KeyRound...' },
      { name: 'description', label: 'Descripción', type: 'textarea', full: true },
      orderField,
      activeField,
    ],
  },
  services: {
    key: 'services',
    translatable: true,
    label: 'Servicios',
    singular: 'Servicio',
    icon: 'Briefcase',
    group: 'Contenido',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'title', label: 'Título' },
      { key: 'featured', label: 'Destacado', type: 'boolean' },
      { key: 'order', label: 'Orden' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true },
      { name: 'slug', label: 'Slug', type: 'text', required: true },
      { name: 'icon', label: 'Icono (Lucide)', type: 'text', placeholder: 'Play, ShieldCheck...' },
      { name: 'shortDesc', label: 'Descripción corta', type: 'textarea', full: true },
      { name: 'description', label: 'Descripción completa', type: 'textarea', full: true },
      { name: 'image', label: 'Imagen', type: 'image', full: true },
      { name: 'price', label: 'Precio (texto)', type: 'text' },
      { name: 'ctaText', label: 'Texto del botón', type: 'text' },
      { name: 'ctaLink', label: 'Enlace del botón', type: 'text' },
      { name: 'featured', label: 'Destacado', type: 'boolean' },
      orderField,
      activeField,
    ],
  },
  platforms: {
    key: 'platforms',
    translatable: true,
    label: 'Plataformas',
    singular: 'Plataforma',
    feminine: true,
    icon: 'MonitorPlay',
    group: 'Catálogo',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'logo', label: 'Logo', type: 'image' },
      { key: 'name', label: 'Nombre' },
      { key: 'price', label: 'Precio' },
      { key: 'featured', label: 'Destacada', type: 'boolean' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'name', label: 'Nombre', type: 'text', required: true },
      { name: 'slug', label: 'Slug (dirección de la ficha)', type: 'text', required: true },
      sectionField,
      { name: 'logo', label: 'Logo', type: 'image', full: true },
      { name: 'description', label: 'Descripción corta', type: 'textarea', full: true },
      detailsField,
      { name: 'price', label: 'Precio (texto)', type: 'text' },
      durationsField,
      profilesField,
      { name: 'url', label: 'Web oficial (no se muestra)', type: 'text' },
      orderField,
      featuredField,
      activeField,
    ],
  },
  licenses: {
    key: 'licenses',
    translatable: true,
    label: 'Licencias',
    singular: 'Licencia',
    feminine: true,
    icon: 'KeyRound',
    group: 'Catálogo',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'image', label: 'Imagen', type: 'image' },
      { key: 'name', label: 'Nombre' },
      { key: 'type', label: 'Tipo', type: 'badge' },
      { key: 'price', label: 'Precio' },
      { key: 'featured', label: 'Destacada', type: 'boolean' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'name', label: 'Nombre', type: 'text', required: true },
      { name: 'slug', label: 'Slug (dirección de la ficha)', type: 'text', required: true },
      { name: 'type', label: 'Tipo', type: 'text', placeholder: 'Sistema Operativo, Diseño...' },
      sectionField,
      { name: 'image', label: 'Imagen', type: 'image', full: true },
      { name: 'description', label: 'Descripción corta', type: 'textarea', full: true },
      { name: 'features', label: 'Qué incluye (una cosa por línea)', type: 'textarea', full: true },
      detailsField,
      { name: 'price', label: 'Precio (texto)', type: 'text' },
      orderField,
      featuredField,
      activeField,
    ],
  },
  combos: {
    key: 'combos',
    translatable: true,
    label: 'Combos',
    singular: 'Combo',
    icon: 'Layers',
    group: 'Catálogo',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'name', label: 'Nombre' },
      { key: 'price', label: 'Precio' },
      { key: 'featured', label: 'Destacado', type: 'boolean' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'name', label: 'Nombre', type: 'text', required: true, placeholder: 'Combo Cine' },
      { name: 'slug', label: 'Slug (dirección de la ficha)', type: 'text', required: true, placeholder: 'combo-cine' },
      {
        name: 'platformIds',
        label: 'Plataformas incluidas',
        type: 'multirelation',
        required: true,
        full: true,
        relation: { resource: 'platforms', labelKey: 'name', imageKey: 'logo' },
        help: 'Marca al menos dos.',
      },
      { name: 'description', label: 'Descripción', type: 'textarea', full: true },
      { name: 'price', label: 'Precio (texto)', type: 'text' },
      durationsField,
      { ...profilesField, help: 'Cuántos perfiles se pueden elegir. 0 = no se eligen. Vacío = hasta 5.' },
      orderField,
      featuredField,
      activeField,
    ],
  },
  faqs: {
    key: 'faqs',
    translatable: true,
    label: 'FAQ',
    singular: 'Pregunta',
    feminine: true,
    icon: 'HelpCircle',
    group: 'Contenido',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'question', label: 'Pregunta' },
      { key: 'order', label: 'Orden' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'question', label: 'Pregunta', type: 'text', required: true, full: true },
      { name: 'answer', label: 'Respuesta', type: 'textarea', required: true, full: true },
      { name: 'category', label: 'Categoría', type: 'text' },
      orderField,
      activeField,
    ],
  },
  testimonials: {
    key: 'testimonials',
    translatable: true,
    label: 'Testimonios',
    singular: 'Testimonio',
    icon: 'MessageSquareQuote',
    group: 'Contenido',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'avatar', label: 'Foto', type: 'image', sortable: false },
      { key: 'name', label: 'Cliente' },
      { key: 'role', label: 'Detalle' },
      { key: 'rating', label: 'Estrellas' },
      { key: 'order', label: 'Orden' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'name', label: 'Nombre del cliente', type: 'text', required: true, help: 'Como quiera aparecer: nombre completo, nombre e inicial o solo el nombre.' },
      { name: 'role', label: 'Detalle', type: 'text', placeholder: 'Cliente de streaming · Empresa X', help: 'Opcional: qué contrató, su cargo o su empresa.' },
      {
        name: 'quote',
        label: 'Testimonio',
        type: 'textarea',
        required: true,
        full: true,
        rows: 4,
        help: 'Sus palabras tal cual (máximo 1000 caracteres). Publícalo solo si es real y tienes su permiso.',
      },
      {
        name: 'rating',
        label: 'Estrellas',
        type: 'select',
        options: [
          { value: '', label: 'Sin estrellas' },
          { value: '5', label: '★★★★★ (5)' },
          { value: '4', label: '★★★★ (4)' },
          { value: '3', label: '★★★ (3)' },
          { value: '2', label: '★★ (2)' },
          { value: '1', label: '★ (1)' },
        ],
      },
      { name: 'avatar', label: 'Foto (opcional)', type: 'image', full: true, help: 'Si no hay foto se muestran sus iniciales.' },
      orderField,
      activeField,
    ],
  },
  gallery: {
    key: 'gallery',
    label: 'Galería',
    singular: 'Elemento',
    icon: 'Images',
    group: 'Contenido',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'image', label: 'Imagen', type: 'image' },
      { key: 'title', label: 'Título' },
      { key: 'category', label: 'Categoría', type: 'badge' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true },
      { name: 'image', label: 'Imagen', type: 'image', required: true, full: true },
      { name: 'description', label: 'Descripción', type: 'textarea', full: true },
      { name: 'category', label: 'Categoría', type: 'text' },
      orderField,
      activeField,
    ],
  },
  banners: {
    key: 'banners',
    translatable: true,
    label: 'Banners',
    singular: 'Banner',
    icon: 'GalleryHorizontalEnd',
    group: 'Contenido',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'title', label: 'Título' },
      { key: 'position', label: 'Posición', type: 'badge' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'title', label: 'Título', type: 'text', required: true, full: true },
      { name: 'subtitle', label: 'Subtítulo', type: 'textarea', full: true },
      { name: 'image', label: 'Imagen', type: 'image', full: true },
      { name: 'link', label: 'Enlace', type: 'text' },
      { name: 'position', label: 'Posición', type: 'text', placeholder: 'home' },
      orderField,
      activeField,
    ],
  },
  logos: {
    key: 'logos',
    label: 'Logos',
    singular: 'Logo',
    icon: 'Shapes',
    group: 'Catálogo',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'image', label: 'Logo', type: 'image' },
      { key: 'name', label: 'Nombre' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'name', label: 'Nombre', type: 'text', required: true },
      { name: 'image', label: 'Imagen', type: 'image', required: true, full: true },
      { name: 'url', label: 'URL', type: 'text' },
      orderField,
      activeField,
    ],
  },
  socialLinks: {
    key: 'socialLinks',
    label: 'Redes sociales',
    singular: 'Red social',
    feminine: true,
    icon: 'Share2',
    group: 'Configuración',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'platform', label: 'Plataforma' },
      { key: 'url', label: 'URL' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'platform', label: 'Plataforma', type: 'text', required: true },
      { name: 'url', label: 'URL', type: 'text', required: true, full: true },
      { name: 'icon', label: 'Icono (Lucide)', type: 'text', placeholder: 'Instagram, Facebook...' },
      orderField,
      activeField,
    ],
  },
  contactInfo: {
    key: 'contactInfo',
    translatable: true,
    label: 'Contacto',
    singular: 'Dato de contacto',
    icon: 'Contact',
    group: 'Configuración',
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'label', label: 'Etiqueta' },
      { key: 'value', label: 'Valor' },
      { key: 'type', label: 'Tipo', type: 'badge' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'label', label: 'Etiqueta', type: 'text', required: true },
      { name: 'value', label: 'Valor', type: 'text', required: true, full: true },
      { name: 'icon', label: 'Icono (Lucide)', type: 'text', placeholder: 'Mail, Phone...' },
      {
        name: 'type',
        label: 'Tipo',
        type: 'select',
        options: [
          { value: 'text', label: 'Texto' },
          { value: 'email', label: 'Email' },
          { value: 'phone', label: 'Teléfono' },
          { value: 'whatsapp', label: 'WhatsApp' },
          { value: 'address', label: 'Dirección' },
          { value: 'hours', label: 'Horario' },
        ],
      },
      orderField,
      activeField,
    ],
  },
  seo: {
    key: 'seo',
    translatable: true,
    label: 'SEO',
    singular: 'Página SEO',
    feminine: true,
    icon: 'Search',
    group: 'Configuración',
    searchable: true,
    columns: [
      { key: 'page', label: 'Página' },
      { key: 'title', label: 'Título' },
      { key: 'noindex', label: 'Noindex', type: 'boolean' },
    ],
    fields: [
      { name: 'page', label: 'Página (clave)', type: 'text', required: true, help: 'Claves: home, servicios, proyectos, blog, sobre-mi, contacto' },
      { name: 'title', label: 'Título SEO', type: 'text', required: true, full: true },
      { name: 'description', label: 'Meta descripción', type: 'textarea', required: true, full: true },
      { name: 'keywords', label: 'Palabras clave', type: 'textarea', full: true },
      { name: 'ogImage', label: 'Imagen Open Graph', type: 'image', full: true },
      { name: 'canonical', label: 'URL canónica', type: 'text' },
      { name: 'noindex', label: 'No indexar', type: 'boolean' },
    ],
  },
  settings: {
    key: 'settings',
    translatable: true,
    label: 'Configuración general',
    singular: 'Ajuste',
    icon: 'Settings',
    group: 'Configuración',
    searchable: true,
    columns: [
      { key: 'label', label: 'Ajuste' },
      { key: 'key', label: 'Clave' },
      { key: 'value', label: 'Valor' },
      { key: 'group', label: 'Grupo', type: 'badge' },
    ],
    fields: [
      { name: 'key', label: 'Clave', type: 'text', required: true, help: 'ej: siteName' },
      { name: 'label', label: 'Etiqueta', type: 'text' },
      { name: 'value', label: 'Valor', type: 'textarea', full: true },
      { name: 'group', label: 'Grupo', type: 'text', placeholder: 'general' },
      {
        name: 'type',
        label: 'Tipo de campo',
        type: 'select',
        options: [
          { value: 'text', label: 'Texto' },
          { value: 'textarea', label: 'Texto largo' },
          { value: 'color', label: 'Color' },
          { value: 'image', label: 'Imagen' },
          { value: 'boolean', label: 'Booleano' },
        ],
      },
    ],
  },
  users: {
    key: 'users',
    label: 'Usuarios',
    singular: 'Usuario',
    icon: 'Users',
    group: 'Sistema',
    adminOnly: true,
    hasActive: true,
    searchable: true,
    columns: [
      { key: 'name', label: 'Nombre' },
      { key: 'email', label: 'Email' },
      { key: 'role', label: 'Rol', type: 'badge' },
      { key: 'active', label: 'Estado', type: 'boolean' },
    ],
    fields: [
      { name: 'name', label: 'Nombre', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'text', required: true },
      { name: 'password', label: 'Contraseña', type: 'password', help: 'Déjalo vacío para no cambiarla.' },
      {
        name: 'role',
        label: 'Rol',
        type: 'select',
        options: [
          { value: 'ADMIN', label: 'Administrador' },
          { value: 'EDITOR', label: 'Editor' },
        ],
      },
      activeField,
    ],
  },
};

export const RESOURCE_GROUPS = ['Proyectos y blog', 'Contenido', 'Catálogo', 'Configuración', 'Sistema'];

export function getResourceDef(key: string): ResourceDef | null {
  return RESOURCES[key] ?? null;
}
