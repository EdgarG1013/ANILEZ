import api from './axios';
import type { Respuesta } from './respuesta';
import type { AnimeCard, Episodio, LinkExterno, Medio, Personaje } from './catalogoService';
import type { Estado } from '../store/biblioteca';

// ─── Títulos propios ─────────────────────────────────────────────────────────
// Anime y manga que el usuario crea a mano porque no están en el catálogo. La ficha tiene la
// misma forma que el detalle del catálogo (AnimeDetalle / MangaDetalle) para mostrarla con los
// mismos componentes; el seguimiento (estado, progreso, puntuación…) va aparte, como en la biblioteca.

/** Título del catálogo enlazado como relacionado o similar */
export interface TarjetaEnlazada extends AnimeCard {
  medio: Medio;
}

export interface FichaPropia {
  titulo: string;
  tituloIngles?: string;
  tituloJapones?: string;
  score: number;
  votos: number;
  rank: number;
  popularidad: number;
  tipo: string;
  year: number;
  /** Estado de emisión o publicación */
  estado: string;
  fuente: string;
  generos: string[];
  sinopsis: string;
  img: string;
  personajes: Personaje[];
  relacionados: TarjetaEnlazada[];
  similares: TarjetaEnlazada[];
  externales: LinkExterno[];
  // Solo anime
  estudio?: string;
  eps?: number;
  clasificacion?: string;
  duracion?: string;
  banner?: string;
  trailerYtId?: string;
  openings?: string[];
  endings?: string[];
  episodios?: Episodio[];
  streaming?: LinkExterno[];
  // Solo manga
  volumenes?: number;
  capitulos?: number;
  autores?: string[];
}

export interface TituloPropio {
  id: string;
  medio: Medio;
  titulo: string;
  datos: FichaPropia;
  estado: Estado;
  progreso: number;
  puntuacion: number;
  favorito: boolean;
  notas: string;
  creadoEn: string;
  actualizadoEn: string;
}

/** Lo que muestra la tarjeta del listado (sin la ficha completa) */
export interface TituloPropioResumen {
  id: string;
  medio: Medio;
  titulo: string;
  img: string;
  tipo: string;
  year: number;
  estadoEmision: string;
  generos: string[];
  /** Episodios o capítulos (0 si no se conoce) */
  total: number;
  estado: Estado;
  progreso: number;
  puntuacion: number;
  favorito: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface GuardarTituloPropio {
  medio: Medio;
  datos: Partial<FichaPropia> & { titulo: string };
  estado?: Estado;
  progreso?: number;
  puntuacion?: number;
  favorito?: boolean;
  notas?: string;
}

export type CambiosTituloPropio = Partial<GuardarTituloPropio>;

const BASE = '/titulos-propios';

export async function obtenerTitulosPropios(): Promise<TituloPropioResumen[]> {
  const res = await api.get<Respuesta<TituloPropioResumen[]>>(BASE);
  return res.data.data;
}

export async function obtenerTituloPropio(id: string): Promise<TituloPropio> {
  const res = await api.get<Respuesta<TituloPropio>>(`${BASE}/${id}`);
  return res.data.data;
}

export async function crearTituloPropio(datos: GuardarTituloPropio): Promise<TituloPropio> {
  const res = await api.post<Respuesta<TituloPropio>>(BASE, datos);
  return res.data.data;
}

export async function actualizarTituloPropio(id: string, cambios: CambiosTituloPropio): Promise<TituloPropio> {
  const res = await api.patch<Respuesta<TituloPropio>>(`${BASE}/${id}`, cambios);
  return res.data.data;
}

export async function eliminarTituloPropio(id: string): Promise<void> {
  await api.delete(`${BASE}/${id}`);
}

/** Sube una imagen (portada, banner o personaje) y devuelve su URL pública */
export async function subirImagenTituloPropio(archivo: File): Promise<string> {
  const formData = new FormData();
  formData.append('archivo', archivo);
  const res = await api.post<Respuesta<{ url: string }>>(`${BASE}/imagenes`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data.url;
}
