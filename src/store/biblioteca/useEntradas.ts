import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import type { CatalogoItem, Medio } from "../../api/catalogoService";
import {
  agregarALista,
  actualizarLista,
  eliminarDeLista,
  type ActualizarListaPayload,
} from "../../api/listaService";
import type { Entrada, Estado } from "./tipos";

// ─── Entradas de la biblioteca personal (listas de anime/manga) ──────────────
// Todas las operaciones son optimistas: se actualiza la UI al instante y, si el
// backend falla, se revierte el cambio.

const esLaMisma = (medio: Medio, id: number) => (e: Entrada) => e.medio === medio && e.id === id;

// Campos de Entrada que el backend permite actualizar
const CAMPOS_ACTUALIZABLES = [
  "estado", "progreso", "favorito", "puntuacion", "notas",
  "fechaInicio", "fechaFin", "orden", "etiquetas",
] as const satisfies readonly (keyof ActualizarListaPayload & keyof Entrada)[];

function aPayload(cambios: Partial<Entrada>): ActualizarListaPayload {
  const payload: Record<string, unknown> = {};
  for (const campo of CAMPOS_ACTUALIZABLES) {
    if (cambios[campo] !== undefined) payload[campo] = cambios[campo];
  }
  return payload as ActualizarListaPayload;
}

export function useEntradas(inicial: Entrada[]) {
  const [entradas, setEntradas] = useState<Entrada[]>(inicial);

  const agregar = useCallback(async (item: CatalogoItem, medio: Medio, estado?: Estado, puntuacion = 0) => {
    const porDefecto: Estado = estado ?? (medio === "anime" ? "por-ver" : "por-leer");

    const nueva: Entrada = {
      listaId: null,
      id: item.id,
      medio,
      titulo: item.title,
      img: item.img,
      tipo: item.type,
      estado: porDefecto,
      progreso: 0,
      total: item.total,
      favorito: false,
      puntuacion,
      notas: "",
      fechaInicio: "",
      fechaFin: "",
      agregado: new Date().toISOString(),
      orden: 0,
      etiquetas: item.genres,
      urlRespaldo: null,
    };

    const existente = entradas.find(esLaMisma(medio, item.id));
    if (existente) return existente;

    setEntradas(prev => (prev.some(esLaMisma(medio, item.id)) ? prev : [...prev, nueva]));

    try {
      const resultado = await agregarALista({
        tenraiId: String(item.id),
        medio,
        estado: porDefecto,
        ...(puntuacion > 0 && { puntuacion }),
        etiquetas: item.genres,
        datosCatalogo: item as unknown as Record<string, unknown>,
      });
      const guardada = { ...nueva, listaId: resultado.id, urlRespaldo: resultado.urlRespaldo };
      setEntradas(prev => prev.map(e => (esLaMisma(medio, item.id)(e) ? guardada : e)));
      return guardada;
    } catch (err) {
      console.error("Error agregando al backend:", err);
      setEntradas(prev => prev.filter(e => !esLaMisma(medio, item.id)(e)));
      return null;
    }
  }, [entradas]);

  const quitar = useCallback(async (medio: Medio, id: number) => {
    const entrada = entradas.find(esLaMisma(medio, id));
    setEntradas(prev => prev.filter(e => !esLaMisma(medio, id)(e)));

    if (entrada?.listaId) {
      try {
        await eliminarDeLista(entrada.listaId);
      } catch (err) {
        console.error("Error eliminando del backend:", err);
        setEntradas(prev => [...prev, entrada]);
      }
    }
  }, [entradas]);

  const actualizar = useCallback(async (medio: Medio, id: number, cambios: Partial<Entrada>) => {
    const entrada = entradas.find(esLaMisma(medio, id));
    if (!entrada) return;

    setEntradas(prev => prev.map(e => (esLaMisma(medio, id)(e) ? { ...e, ...cambios } : e)));

    if (entrada.listaId) {
      try {
        await actualizarLista(entrada.listaId, aPayload(cambios));
      } catch (err) {
        console.error("Error actualizando en backend:", err);
        setEntradas(prev => prev.map(e => (esLaMisma(medio, id)(e) ? entrada : e)));
      }
    }
  }, [entradas]);

  const reordenar = useCallback((medio: Medio, _estado: Estado | "todos", clavesOrdenadas: string[]) => {
    setEntradas(prev =>
      prev.map(e => {
        const i = clavesOrdenadas.indexOf(`${e.medio}:${e.id}`);
        return e.medio === medio && i !== -1 ? { ...e, orden: i } : e;
      }),
    );
  }, []);

  return {
    entradas,
    setEntradas: setEntradas as Dispatch<SetStateAction<Entrada[]>>,
    agregar,
    quitar,
    actualizar,
    reordenar,
  };
}
