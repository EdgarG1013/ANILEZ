import type { Medio } from "../../api/catalogoService";
import type { FichaPropia, GuardarTituloPropio, TarjetaEnlazada, TituloPropio } from "../../api/titulosPropiosService";
import type { Estado } from "../../store/biblioteca";

// ─── Modelo del formulario de títulos propios ────────────────────────────────
// El formulario trabaja con su propio estado (textos y números "vacíos" permitidos) y lo
// convierte a la ficha de la API solo al guardar. Aquí viven también los pasos del asistente,
// la validación (los mismos límites que la API) y el cálculo de qué tan completa está la ficha.

export interface PersonajeForm { clave: string; nombre: string; rol: string; img: string; seiyuu: string }
export interface EpisodioForm { clave: string; num: number; titulo: string; fecha: string }
export interface EnlaceForm { clave: string; nombre: string; url: string }

export interface Formulario {
  medio: Medio;
  // Lo básico
  titulo: string;
  tituloIngles: string;
  tituloJapones: string;
  tipo: string;
  estadoEmision: string;
  year: number | null;
  generos: string[];
  sinopsis: string;
  // Imágenes
  img: string;
  banner: string;
  // Ficha técnica
  estudio: string;
  eps: number | null;
  duracion: string;
  clasificacion: string;
  fuente: string;
  trailer: string;
  autores: string[];
  capitulos: number | null;
  volumenes: number | null;
  score: number | null;
  votos: number | null;
  rank: number | null;
  popularidad: number | null;
  // Contenido
  personajes: PersonajeForm[];
  episodios: EpisodioForm[];
  openings: string[];
  endings: string[];
  // Enlaces
  streaming: EnlaceForm[];
  externales: EnlaceForm[];
  relacionados: TarjetaEnlazada[];
  similares: TarjetaEnlazada[];
  // Seguimiento
  estado: Estado;
  progreso: number | null;
  puntuacion: number;
  favorito: boolean;
  notas: string;
}

let contador = 0;
/** Clave estable para las filas repetibles (React necesita una que no sea el índice) */
export const nuevaClave = () => `f${Date.now().toString(36)}${(contador++).toString(36)}`;

export const ESTADO_INICIAL: Record<Medio, Estado> = { anime: "por-ver", manga: "por-leer" };

export function formularioVacio(medio: Medio = "anime"): Formulario {
  return {
    medio,
    titulo: "", tituloIngles: "", tituloJapones: "", tipo: "", estadoEmision: "", year: null, generos: [], sinopsis: "",
    img: "", banner: "",
    estudio: "", eps: null, duracion: "", clasificacion: "", fuente: "", trailer: "",
    autores: [], capitulos: null, volumenes: null,
    score: null, votos: null, rank: null, popularidad: null,
    personajes: [], episodios: [], openings: [], endings: [],
    streaming: [], externales: [], relacionados: [], similares: [],
    estado: ESTADO_INICIAL[medio], progreso: null, puntuacion: 0, favorito: false, notas: "",
  };
}

/** Al cambiar de medio, el estado de seguimiento equivalente ("viendo" ↔ "leyendo"…) */
export function estadoEquivalente(estado: Estado, medio: Medio): Estado {
  const mapa: Record<string, Estado> =
    medio === "anime" ? { leyendo: "viendo", "por-leer": "por-ver" } : { viendo: "leyendo", "por-ver": "por-leer" };
  return mapa[estado] ?? estado;
}

const sinCero = (n: number | undefined) => (n ? n : null);

export function deTituloPropio(t: TituloPropio): Formulario {
  const d = t.datos;
  return {
    ...formularioVacio(t.medio),
    titulo: d.titulo,
    tituloIngles: d.tituloIngles ?? "",
    tituloJapones: d.tituloJapones ?? "",
    tipo: d.tipo,
    estadoEmision: d.estado,
    year: sinCero(d.year),
    generos: d.generos,
    sinopsis: d.sinopsis,
    img: d.img,
    banner: d.banner ?? "",
    estudio: d.estudio ?? "",
    eps: sinCero(d.eps),
    duracion: d.duracion ?? "",
    clasificacion: d.clasificacion ?? "",
    fuente: d.fuente,
    trailer: d.trailerYtId ?? "",
    autores: d.autores ?? [],
    capitulos: sinCero(d.capitulos),
    volumenes: sinCero(d.volumenes),
    score: sinCero(d.score),
    votos: sinCero(d.votos),
    rank: sinCero(d.rank),
    popularidad: sinCero(d.popularidad),
    personajes: d.personajes.map(p => ({ clave: nuevaClave(), nombre: p.nombre, rol: p.rol, img: p.img ?? "", seiyuu: p.seiyuu ?? "" })),
    episodios: (d.episodios ?? []).map(e => ({ clave: nuevaClave(), num: e.num, titulo: e.titulo, fecha: e.fecha })),
    openings: d.openings ?? [],
    endings: d.endings ?? [],
    streaming: (d.streaming ?? []).map(e => ({ clave: nuevaClave(), ...e })),
    externales: d.externales.map(e => ({ clave: nuevaClave(), ...e })),
    relacionados: d.relacionados,
    similares: d.similares,
    estado: t.estado,
    progreso: t.progreso || null,
    puntuacion: t.puntuacion,
    favorito: t.favorito,
    notas: t.notas,
  };
}

// ─── Utilidades de los campos ────────────────────────────────────────────────

/** Acepta un enlace de YouTube en cualquier formato (o el id solo) y devuelve el id del video */
export function idDeYoutube(texto: string): string | null {
  const t = texto.trim();
  if (!t) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t;
  try {
    const url = new URL(t.startsWith("http") ? t : `https://${t}`);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return valido(url.pathname.slice(1));
    if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
      const v = url.searchParams.get("v");
      if (v) return valido(v);
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
      if (m) return valido(m[1]);
    }
  } catch {
    // No es una URL
  }
  return null;
}
const valido = (id: string) => (/^[A-Za-z0-9_-]{11}$/.test(id) ? id : null);

export const esUrlHttp = (texto: string) => {
  try {
    const u = new URL(texto.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

/** Agrega https:// si el usuario pegó "crunchyroll.com/…" sin el protocolo */
export function normalizarUrl(texto: string): string {
  const t = texto.trim();
  if (!t || /^[a-z][a-z0-9+.-]*:/i.test(t)) return t;
  return /^[\w-]+(\.[\w-]+)+/.test(t) ? `https://${t}` : t;
}

const SITIOS: Record<string, string> = {
  "crunchyroll.com": "Crunchyroll", "netflix.com": "Netflix", "primevideo.com": "Prime Video",
  "amazon.com": "Amazon", "disneyplus.com": "Disney+", "hulu.com": "Hulu", "max.com": "Max",
  "hidive.com": "HIDIVE", "bilibili.tv": "Bilibili", "bilibili.com": "Bilibili", "youtube.com": "YouTube",
  "youtu.be": "YouTube", "muse.asia": "Muse Asia", "funimation.com": "Funimation", "animelab.com": "AnimeLab",
  "x.com": "X (Twitter)", "twitter.com": "X (Twitter)", "instagram.com": "Instagram", "facebook.com": "Facebook",
  "tiktok.com": "TikTok", "wikipedia.org": "Wikipedia", "myanimelist.net": "MyAnimeList", "anilist.co": "AniList",
  "kitsu.app": "Kitsu", "mangadex.org": "MangaDex", "mangaplus.shueisha.co.jp": "MANGA Plus",
  "viz.com": "VIZ", "webtoons.com": "WEBTOON", "tapas.io": "Tapas", "kodansha.us": "Kodansha",
};

/** Nombre legible del sitio a partir de la URL ("https://www.crunchyroll.com/…" → "Crunchyroll") */
export function nombreDeSitio(url: string): string {
  try {
    const host = new URL(normalizarUrl(url)).hostname.replace(/^www\.|^m\./, "");
    const conocido = Object.keys(SITIOS).find(d => host === d || host.endsWith(`.${d}`));
    if (conocido) return SITIOS[conocido];
    if (host.endsWith("wikipedia.org")) return "Wikipedia";
    const base = host.split(".").slice(-2, -1)[0] ?? host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "";
  }
}

// ─── Pasos del asistente ─────────────────────────────────────────────────────

export type IdPaso = "basico" | "imagenes" | "ficha" | "contenido" | "enlaces" | "seguimiento";

export function pasosPara(medio: Medio): { id: IdPaso; titulo: string; descripcion: string }[] {
  return [
    { id: "basico", titulo: "Lo básico", descripcion: "Título, tipo, géneros y sinopsis" },
    { id: "imagenes", titulo: "Imágenes", descripcion: medio === "anime" ? "Portada y banner" : "Portada" },
    {
      id: "ficha",
      titulo: "Ficha técnica",
      descripcion: medio === "anime" ? "Estudio, episodios, clasificación y tráiler" : "Autores, capítulos y volúmenes",
    },
    {
      id: "contenido",
      titulo: medio === "anime" ? "Personajes y episodios" : "Personajes",
      descripcion: medio === "anime" ? "Reparto, episodios y canciones" : "Los personajes de la historia",
    },
    {
      id: "enlaces",
      titulo: "Enlaces",
      descripcion: medio === "anime" ? "Dónde verlo, sitios y títulos relacionados" : "Sitios y títulos relacionados",
    },
    { id: "seguimiento", titulo: "Tu seguimiento", descripcion: "Estado, progreso, puntuación y notas" },
  ];
}

// ─── Validación (mismos límites que la API) ──────────────────────────────────

export type Errores = Partial<Record<string, string>>;

/** Paso al que pertenece cada campo con error, para llevar al usuario allí */
export function pasoDeCampo(campo: string): IdPaso {
  if (["img", "banner"].includes(campo)) return "imagenes";
  if (["estudio", "eps", "duracion", "clasificacion", "fuente", "trailer", "autores", "capitulos", "volumenes", "score", "votos", "rank", "popularidad"].includes(campo)) return "ficha";
  if (/^(personajes|episodios|openings|endings)/.test(campo)) return "contenido";
  if (/^(streaming|externales|relacionados|similares)/.test(campo)) return "enlaces";
  if (["estado", "progreso", "puntuacion", "favorito", "notas"].includes(campo)) return "seguimiento";
  return "basico";
}

export function validar(f: Formulario): Errores {
  const e: Errores = {};
  const max = (campo: keyof Formulario, n: number, nombre: string) => {
    const v = f[campo];
    if (typeof v === "string" && v.trim().length > n) e[campo] = `${nombre} puede tener hasta ${n} caracteres`;
  };
  const url = (campo: string, valor: string) => {
    if (valor.trim() && !esUrlHttp(valor)) e[campo] = "Debe ser una dirección que empiece con http:// o https://";
  };
  const rango = (campo: keyof Formulario, min: number, maxN: number, nombre: string) => {
    const v = f[campo] as number | null;
    if (v != null && (v < min || v > maxN)) e[campo] = `${nombre} debe estar entre ${min} y ${maxN}`;
  };

  if (!f.titulo.trim()) e.titulo = "Ponle un título para poder guardarlo";
  max("titulo", 200, "El título");
  max("tituloIngles", 200, "El título en inglés");
  max("tituloJapones", 200, "El título original");
  max("sinopsis", 5000, "La sinopsis");
  max("estudio", 100, "El estudio");
  max("duracion", 40, "La duración");
  max("notas", 2000, "Las notas");
  if (f.year != null && (f.year < 1900 || f.year > 2100)) e.year = "Escribe un año entre 1900 y 2100";
  rango("score", 0, 10, "La puntuación");
  rango("eps", 0, 10000, "Los episodios");
  rango("capitulos", 0, 100000, "Los capítulos");
  rango("volumenes", 0, 100000, "Los volúmenes");
  if (f.generos.length > 20) e.generos = "Puedes poner hasta 20 géneros";
  url("img", f.img);
  url("banner", f.banner);
  if (f.trailer.trim() && !idDeYoutube(f.trailer)) e.trailer = "No reconocemos ese enlace de YouTube";

  f.personajes.forEach((p, i) => {
    if (!p.nombre.trim()) e[`personajes.${i}.nombre`] = "Falta el nombre";
    url(`personajes.${i}.img`, p.img);
  });
  for (const lista of ["streaming", "externales"] as const) {
    f[lista].forEach((l, i) => {
      if (!l.url.trim()) e[`${lista}.${i}.url`] = "Falta el enlace";
      else url(`${lista}.${i}.url`, l.url);
      if (!l.nombre.trim()) e[`${lista}.${i}.nombre`] = "Falta el nombre";
    });
  }
  if (f.progreso != null && f.progreso < 0) e.progreso = "El progreso no puede ser negativo";
  return e;
}

// ─── Qué tan completa está la ficha ──────────────────────────────────────────

export interface Pendiente { etiqueta: string; paso: IdPaso }

export function completitud(f: Formulario): { porcentaje: number; pendientes: Pendiente[] } {
  const anime = f.medio === "anime";
  const checks: [boolean, string, IdPaso][] = [
    [Boolean(f.titulo.trim()), "Título", "basico"],
    [Boolean(f.tipo), "Tipo", "basico"],
    [Boolean(f.estadoEmision), anime ? "Estado de emisión" : "Estado de publicación", "basico"],
    [f.year != null, "Año", "basico"],
    [f.generos.length > 0, "Géneros", "basico"],
    [f.sinopsis.trim().length > 0, "Sinopsis", "basico"],
    [Boolean(f.img), "Portada", "imagenes"],
    ...(anime
      ? ([
          [Boolean(f.banner), "Banner", "imagenes"],
          [Boolean(f.estudio.trim()), "Estudio", "ficha"],
          [f.eps != null, "Episodios", "ficha"],
          [Boolean(f.clasificacion), "Clasificación", "ficha"],
          [Boolean(idDeYoutube(f.trailer)), "Tráiler", "ficha"],
          [f.episodios.length > 0, "Lista de episodios", "contenido"],
        ] as [boolean, string, IdPaso][])
      : ([
          [f.autores.length > 0, "Autores", "ficha"],
          [f.capitulos != null, "Capítulos", "ficha"],
        ] as [boolean, string, IdPaso][])),
    [Boolean(f.fuente), "Fuente", "ficha"],
    [f.personajes.length > 0, "Personajes", "contenido"],
    [f.externales.length > 0 || f.streaming.length > 0, "Enlaces", "enlaces"],
  ];
  const hechos = checks.filter(c => c[0]).length;
  return {
    porcentaje: Math.round((hechos / checks.length) * 100),
    pendientes: checks.filter(c => !c[0]).map(([, etiqueta, paso]) => ({ etiqueta, paso })),
  };
}

// ─── Conversión a la API ─────────────────────────────────────────────────────

const limpio = (s: string) => s.trim();
const opcional = (s: string) => s.trim() || undefined;

export function aPayload(f: Formulario): GuardarTituloPropio {
  const anime = f.medio === "anime";
  const datos: Partial<FichaPropia> & { titulo: string } = {
    titulo: limpio(f.titulo),
    tituloIngles: opcional(f.tituloIngles),
    tituloJapones: opcional(f.tituloJapones),
    tipo: limpio(f.tipo),
    estado: limpio(f.estadoEmision),
    year: f.year ?? 0,
    fuente: limpio(f.fuente),
    generos: f.generos,
    sinopsis: limpio(f.sinopsis),
    img: limpio(f.img),
    score: f.score ?? 0,
    votos: f.votos ?? 0,
    rank: f.rank ?? 0,
    popularidad: f.popularidad ?? 0,
    personajes: f.personajes.map(p => ({
      nombre: limpio(p.nombre),
      rol: limpio(p.rol),
      img: opcional(p.img),
      seiyuu: anime ? opcional(p.seiyuu) : undefined,
    })),
    relacionados: f.relacionados,
    similares: f.similares,
    externales: f.externales.map(({ nombre, url }) => ({ nombre: limpio(nombre), url: limpio(url) })),
  };

  if (anime) {
    Object.assign(datos, {
      estudio: limpio(f.estudio),
      eps: f.eps ?? 0,
      duracion: limpio(f.duracion),
      clasificacion: limpio(f.clasificacion),
      banner: limpio(f.banner),
      trailerYtId: idDeYoutube(f.trailer) ?? undefined,
      openings: f.openings,
      endings: f.endings,
      episodios: f.episodios.map(e => ({ num: e.num, titulo: limpio(e.titulo), fecha: limpio(e.fecha) })),
      streaming: f.streaming.map(({ nombre, url }) => ({ nombre: limpio(nombre), url: limpio(url) })),
    });
  } else {
    Object.assign(datos, { autores: f.autores, capitulos: f.capitulos ?? 0, volumenes: f.volumenes ?? 0 });
  }

  return {
    medio: f.medio,
    datos,
    estado: f.estado,
    progreso: f.progreso ?? 0,
    puntuacion: f.puntuacion,
    favorito: f.favorito,
    notas: f.notas.trim(),
  };
}

/** Total de episodios o capítulos para el progreso */
export const totalDe = (f: Formulario) => (f.medio === "anime" ? f.eps : f.capitulos) ?? 0;

// ─── Opciones sugeridas ──────────────────────────────────────────────────────

export const GENEROS_SUGERIDOS = [
  "Acción", "Aventura", "Comedia", "Drama", "Fantasía", "Romance", "Sci-Fi", "Misterio", "Suspenso",
  "Terror", "Sobrenatural", "Recuentos de la vida", "Deportes", "Mecha", "Psicológico", "Música",
  "Escolar", "Isekai", "Histórico", "Militar", "Magia", "Gourmet", "Ecchi",
];

export const TIPOS_PROPIOS: Record<Medio, string[]> = {
  anime: ["TV", "Movie", "OVA", "ONA", "Special", "Music"],
  manga: ["Manga", "Manhwa", "Manhua", "Novel", "Light Novel", "One-shot", "Doujinshi", "Webtoon"],
};

export const ESTADOS_EMISION: Record<Medio, string[]> = {
  anime: ["En emisión", "Finalizado", "Próximamente", "Pausado", "Cancelado"],
  manga: ["En publicación", "Finalizado", "Próximamente", "En pausa", "Cancelado"],
};

export const FUENTES: Record<Medio, string[]> = {
  anime: ["Original", "Manga", "Light Novel", "Novela", "Web manga", "Videojuego", "Novela visual", "Otro"],
  manga: ["Original", "Novela", "Light Novel", "Web novel", "Anime", "Videojuego", "Otro"],
};

export const CLASIFICACIONES = [
  "G - Todas las edades",
  "PG - Niños",
  "PG-13 - Mayores de 13",
  "R - 17+ (violencia y lenguaje)",
  "R+ - Desnudez leve",
];

export const DURACIONES = ["24 min por ep.", "12 min por ep.", "45 min por ep.", "5 min por ep.", "1 h 30 min", "2 h"];

export const ROLES = ["Principal", "Secundario"];

export const SUGERENCIAS_STREAMING = ["Crunchyroll", "Netflix", "Prime Video", "Disney+", "HIDIVE", "YouTube"];
export const SUGERENCIAS_EXTERNOS = ["Sitio oficial", "X (Twitter)", "Wikipedia", "MyAnimeList", "AniList", "Instagram"];
