import api from './axios';
import type { Respuesta } from './respuesta';

// ─── Listas personalizadas (sección propia del panel) ────────────────────────
// Cada item referencia una entrada de la biblioteca por su id (`entradaId` = listaId de la Entrada).

export interface ItemListaPersonalApi {
  entradaId: string;
  orden: number;
  agregadoEn: string;
}

export interface ListaPersonalApi {
  id: string;
  nombre: string;
  descripcion: string;
  creadoEn: string;
  items: ItemListaPersonalApi[];
}

const BASE = '/listas-personalizadas';

export async function obtenerListasPersonales(): Promise<ListaPersonalApi[]> {
  const res = await api.get<Respuesta<ListaPersonalApi[]>>(BASE);
  return res.data.data;
}

export async function crearListaPersonal(nombre: string, descripcion = ''): Promise<ListaPersonalApi> {
  const res = await api.post<Respuesta<ListaPersonalApi>>(BASE, { nombre, descripcion });
  return res.data.data;
}

export async function actualizarListaPersonal(
  id: string,
  cambios: { nombre?: string; descripcion?: string },
): Promise<ListaPersonalApi> {
  const res = await api.patch<Respuesta<ListaPersonalApi>>(`${BASE}/${id}`, cambios);
  return res.data.data;
}

export async function eliminarListaPersonal(id: string): Promise<void> {
  await api.delete(`${BASE}/${id}`);
}

export async function agregarAListaPersonal(id: string, entradaId: string): Promise<ItemListaPersonalApi> {
  const res = await api.post<Respuesta<ItemListaPersonalApi>>(`${BASE}/${id}/items`, { entradaId });
  return res.data.data;
}

export async function quitarDeListaPersonal(id: string, entradaId: string): Promise<void> {
  await api.delete(`${BASE}/${id}/items/${entradaId}`);
}

export async function reordenarListaPersonal(id: string, entradaIds: string[]): Promise<void> {
  await api.patch(`${BASE}/${id}/items`, { entradaIds });
}
