import { useCallback, useState } from "react";
import {
  agregarAListaPersonal as agregarApi,
  actualizarListaPersonal as actualizarApi,
  crearListaPersonal as crearApi,
  eliminarListaPersonal as eliminarApi,
  quitarDeListaPersonal as quitarApi,
  reordenarListaPersonal as reordenarApi,
} from "../../api/listasPersonalizadasService";
import type { ListaPersonal } from "./tipos";

// ─── Listas personalizadas (sección propia del panel) ────────────────────────
// Los items solo guardan el id de la entrada de la biblioteca: los datos que se muestran
// (título, estado, progreso…) salen de `entradas`. Crear, renombrar y eliminar esperan a
// la API (para mostrar errores como "nombre repetido"); agregar, quitar y reordenar son
// optimistas y se resincroniza si fallan.

export function useListasPersonales(inicial: ListaPersonal[], resincronizar: () => Promise<void>) {
  const [listasPersonales, setListasPersonales] = useState<ListaPersonal[]>(inicial);

  const editar = useCallback((id: string, fn: (l: ListaPersonal) => ListaPersonal) => {
    setListasPersonales(prev => prev.map(l => (l.id === id ? fn(l) : l)));
  }, []);

  const crearListaPersonal = useCallback(async (nombre: string, descripcion = "") => {
    const nueva = await crearApi(nombre, descripcion);
    setListasPersonales(prev => [...prev, nueva]);
    return nueva;
  }, []);

  const actualizarListaPersonal = useCallback(async (id: string, cambios: { nombre?: string; descripcion?: string }) => {
    const actualizada = await actualizarApi(id, cambios);
    editar(id, l => ({ ...l, nombre: actualizada.nombre, descripcion: actualizada.descripcion }));
    return actualizada;
  }, [editar]);

  const eliminarListaPersonal = useCallback(async (id: string) => {
    await eliminarApi(id);
    setListasPersonales(prev => prev.filter(l => l.id !== id));
  }, []);

  const agregarAListaPersonal = useCallback(async (id: string, entradaId: string) => {
    editar(id, l => (l.items.some(i => i.entradaId === entradaId) ? l : {
      ...l,
      items: [...l.items, { entradaId, orden: l.items.length, agregadoEn: new Date().toISOString() }],
    }));
    try {
      await agregarApi(id, entradaId);
    } catch (err) {
      console.error("Error agregando a la lista personalizada:", err);
      void resincronizar();
      throw err;
    }
  }, [editar, resincronizar]);

  const quitarDeListaPersonal = useCallback(async (id: string, entradaId: string) => {
    editar(id, l => ({ ...l, items: l.items.filter(i => i.entradaId !== entradaId) }));
    try {
      await quitarApi(id, entradaId);
    } catch (err) {
      console.error("Error quitando de la lista personalizada:", err);
      void resincronizar();
    }
  }, [editar, resincronizar]);

  const reordenarListaPersonal = useCallback((id: string, entradaIds: string[]) => {
    const posicion = new Map(entradaIds.map((e, i) => [e, i]));
    editar(id, l => ({
      ...l,
      items: l.items.map(i => (posicion.has(i.entradaId) ? { ...i, orden: posicion.get(i.entradaId)! } : i)),
    }));
    reordenarApi(id, entradaIds).catch(err => {
      console.error("Error reordenando la lista personalizada:", err);
      void resincronizar();
    });
  }, [editar, resincronizar]);

  return {
    listasPersonales,
    setListasPersonales,
    crearListaPersonal,
    actualizarListaPersonal,
    eliminarListaPersonal,
    agregarAListaPersonal,
    quitarDeListaPersonal,
    reordenarListaPersonal,
  };
}
