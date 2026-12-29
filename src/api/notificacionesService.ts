import api from './axios';
import type { Respuesta } from './respuesta';

// ─── Notificaciones: noticias de los títulos de la biblioteca ────────────────

export interface Notificacion {
  id: string;
  leida: boolean;
  /** Títulos de la biblioteca de los que trata la noticia */
  titulos: string[];
  creadoEn: string;
  noticia: { id: number; titulo: string; img: string | null; publicadaEn: string };
}

export interface ListaNotificaciones {
  noLeidas: number;
  items: Notificacion[];
}

export async function obtenerNotificaciones(): Promise<ListaNotificaciones> {
  const res = await api.get<Respuesta<ListaNotificaciones>>('/notificaciones');
  return res.data.data;
}

export async function marcarNotificacionLeida(id: string): Promise<void> {
  await api.patch(`/notificaciones/${id}/leida`);
}

export async function marcarTodasLeidas(): Promise<void> {
  await api.patch('/notificaciones/leidas');
}
