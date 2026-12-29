import api from './axios';
import type { Respuesta } from './respuesta';
import type { Medio } from './catalogoService';

// ─── Noticias (de MyAnimeList, vía Tenrai; en inglés) ────────────────────────

export interface NoticiaResumen {
  id: number;
  titulo: string;
  extracto: string;
  img: string | null;
  autor: string | null;
  fecha: string | null;
  url: string;
  comentarios: number | null;
  /** Solo en "De mi biblioteca": títulos del usuario de los que trata */
  titulos?: string[];
}

export interface TituloRelacionado {
  medio: Medio;
  id: number;
  nombre: string;
}

export interface NoticiaDetalle extends NoticiaResumen {
  autorUrl: string | null;
  foroUrl: string | null;
  /** HTML original: se sanea antes de mostrarlo (ver components/noticias/ContenidoNoticia) */
  html: string;
  relaciones: TituloRelacionado[];
}

export interface PaginaNoticias {
  items: NoticiaResumen[];
  pagina: number;
  hayMas: boolean;
  total: number | null;
}

export interface FiltrosNoticias {
  q?: string;
  etiqueta?: string;
  sfw?: boolean;
}

export async function obtenerNoticiasPagina(pagina: number, f: FiltrosNoticias): Promise<PaginaNoticias> {
  const params: Record<string, string | number> = { pagina };
  if (f.q?.trim()) params.q = f.q.trim();
  if (f.etiqueta) params.etiqueta = f.etiqueta;
  if (f.sfw === false) params.sfw = 'false';
  const res = await api.get<Respuesta<PaginaNoticias>>('/noticias', { params });
  return res.data.data;
}

export async function obtenerNoticiasBiblioteca(pagina: number): Promise<PaginaNoticias> {
  const res = await api.get<Respuesta<PaginaNoticias>>('/noticias/biblioteca', { params: { pagina } });
  return res.data.data;
}

export async function obtenerNoticia(id: number): Promise<NoticiaDetalle> {
  const res = await api.get<Respuesta<NoticiaDetalle>>(`/noticias/${id}`);
  return res.data.data;
}

export async function obtenerEtiquetasNoticias(): Promise<string[]> {
  const res = await api.get<Respuesta<string[]>>('/noticias/etiquetas');
  return res.data.data;
}
