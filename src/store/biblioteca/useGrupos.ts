import { useCallback, useState } from "react";
import type { Medio } from "../../api/catalogoService";
import {
  crearGrupo as crearGrupoApi,
  actualizarGrupo as actualizarGrupoApi,
  eliminarGrupo as eliminarGrupoApi,
  subirPortada,
  crearListaGrupo as crearListaApi,
  actualizarListaGrupo as actualizarListaApi,
  eliminarListaGrupo as eliminarListaApi,
  agregarItemGrupo as agregarItemApi,
  eliminarItemGrupo as eliminarItemApi,
  reordenarItemsLista,
} from "../../api/grupoService";
import { claveDe } from "./constantes";
import { deBackendAGrupo, deBackendAItem, itemVacio } from "./mapeadores";
import type { Entrada, Grupo, ItemListaGrupo, ListaPersonalizada } from "./tipos";

// ─── Grupos de colecciones y sus listas personalizadas ───────────────────────
// Operaciones optimistas; si el backend falla se vuelve a sincronizar todo
// (`resincronizar`) para no dejar la UI en un estado inventado.

type DatosCatalogo = {
  images?: { jpg?: { large_image_url?: string; image_url?: string } };
  img?: string;
  title?: string;
  type?: string;
};

export function useGrupos(
  inicial: Grupo[],
  entradas: Entrada[],
  resincronizar: () => Promise<void>,
) {
  const [grupos, setGrupos] = useState<Grupo[]>(inicial);

  /** Aplica `fn` a la lista `listaId`, esté en el grupo que esté */
  const editarLista = useCallback(
    (listaId: string, fn: (l: ListaPersonalizada) => ListaPersonalizada) => {
      setGrupos(prev => prev.map(g => ({
        ...g,
        listas: g.listas.map(l => (l.id === listaId ? fn(l) : l)),
      })));
    },
    [],
  );

  const crearGrupo = useCallback(async (g: Omit<Grupo, "id" | "creadoEn" | "listas">): Promise<string | null> => {
    try {
      const nuevo = deBackendAGrupo(await crearGrupoApi({
        titulo: g.titulo,
        descripcion: g.descripcion,
        etiquetas: g.etiquetas,
      }));
      setGrupos(prev => [...prev, nuevo]);
      return nuevo.id;
    } catch (err) {
      console.error("Error creando grupo:", err);
      return null;
    }
  }, []);

  const actualizarGrupo = useCallback(async (id: string, cambios: Partial<Grupo>) => {
    setGrupos(prev => prev.map(g => (g.id === id ? { ...g, ...cambios } : g)));
    try {
      await actualizarGrupoApi(id, {
        titulo: cambios.titulo,
        descripcion: cambios.descripcion,
        etiquetas: cambios.etiquetas,
      });
    } catch (err) {
      console.error("Error actualizando grupo:", err);
      void resincronizar();
    }
  }, [resincronizar]);

  const eliminarGrupo = useCallback(async (id: string) => {
    setGrupos(prev => prev.filter(g => g.id !== id));
    try {
      await eliminarGrupoApi(id);
    } catch (err) {
      console.error("Error eliminando grupo:", err);
      void resincronizar();
    }
  }, [resincronizar]);

  const subirPortadaGrupo = useCallback(async (id: string, archivo: File): Promise<string | null> => {
    try {
      const { portadaUrl } = await subirPortada(id, archivo);
      setGrupos(prev => prev.map(g => (g.id === id ? { ...g, portadaUrl } : g)));
      return portadaUrl;
    } catch (err) {
      console.error("Error subiendo portada:", err);
      return null;
    }
  }, []);

  const crearListaGrupo = useCallback(async (grupoId: string, nombre: string): Promise<string | null> => {
    try {
      const nueva = await crearListaApi(grupoId, { nombre });
      setGrupos(prev => prev.map(g => (g.id !== grupoId ? g : {
        ...g,
        listas: [...g.listas, { id: nueva.id, nombre: nueva.nombre, orden: nueva.orden, items: [] }],
      })));
      return nueva.id;
    } catch (err) {
      console.error("Error creando lista:", err);
      return null;
    }
  }, []);

  const actualizarListaGrupo = useCallback(async (listaId: string, data: { nombre?: string; orden?: number }) => {
    editarLista(listaId, l => ({ ...l, ...data }));
    try {
      await actualizarListaApi(listaId, data);
    } catch (err) {
      console.error("Error actualizando lista:", err);
      void resincronizar();
    }
  }, [editarLista, resincronizar]);

  const eliminarListaGrupo = useCallback(async (listaId: string) => {
    setGrupos(prev => prev.map(g => ({ ...g, listas: g.listas.filter(l => l.id !== listaId) })));
    try {
      await eliminarListaApi(listaId);
    } catch (err) {
      console.error("Error eliminando lista:", err);
      void resincronizar();
    }
  }, [resincronizar]);

  const agregarItemGrupo = useCallback(async (
    listaId: string,
    medio: Medio,
    tenraiId: string,
    datosCatalogo?: Record<string, unknown>,
  ) => {
    const clave = claveDe(medio, tenraiId);
    const datos = datosCatalogo ?? {};
    const d = datos as DatosCatalogo;
    const local = entradas.find(e => e.medio === medio && String(e.id) === tenraiId);

    const provisional: ItemListaGrupo = {
      clave,
      medio,
      tenraiId,
      titulo: d.title || local?.titulo || "",
      img: d.images?.jpg?.large_image_url || d.images?.jpg?.image_url || d.img || local?.img || "",
      tipo: d.type || local?.tipo || "",
      datosCatalogo: datos,
      esExterno: !!datosCatalogo,
    };
    editarLista(listaId, l => ({ ...l, items: [...l.items, provisional] }));

    try {
      const r = await agregarItemApi(listaId, { medio, tenraiId, datosCatalogo });
      editarLista(listaId, l => ({
        ...l,
        items: l.items.map(item => (item.clave !== clave ? item : {
          ...item,
          titulo: r.titulo || item.titulo,
          img: r.img || item.img,
          tipo: r.tipo || item.tipo,
          datosCatalogo: r.datosCatalogo || item.datosCatalogo,
          esExterno: r.esExterno,
        })),
      }));
    } catch (err) {
      console.error("Error agregando item:", err);
      void resincronizar();
    }
  }, [editarLista, entradas, resincronizar]);

  const eliminarItemGrupo = useCallback(async (listaId: string, medio: Medio, tenraiId: string) => {
    const clave = claveDe(medio, tenraiId);
    editarLista(listaId, l => ({ ...l, items: l.items.filter(i => i.clave !== clave) }));
    try {
      await eliminarItemApi(listaId, medio, tenraiId);
    } catch (err) {
      console.error("Error eliminando item:", err);
      void resincronizar();
    }
  }, [editarLista, resincronizar]);

  const reordenarItemsGrupo = useCallback(async (listaId: string, items: { medio: Medio; tenraiId: string }[]) => {
    const clavesNuevas = items.map(i => claveDe(i.medio, i.tenraiId));
    editarLista(listaId, l => {
      const porClave = new Map(l.items.map(item => [item.clave, item]));
      return { ...l, items: clavesNuevas.map(k => porClave.get(k) ?? itemVacio(k)) };
    });
    try {
      const resultado = await reordenarItemsLista(listaId, items);
      editarLista(listaId, l => ({ ...l, items: resultado.map(deBackendAItem) }));
    } catch (err) {
      console.error("Error reordenando items:", err);
      void resincronizar();
    }
  }, [editarLista, resincronizar]);

  return {
    grupos,
    setGrupos,
    crearGrupo,
    actualizarGrupo,
    eliminarGrupo,
    subirPortadaGrupo,
    crearListaGrupo,
    actualizarListaGrupo,
    eliminarListaGrupo,
    agregarItemGrupo,
    eliminarItemGrupo,
    reordenarItemsGrupo,
  };
}
