import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Medio } from "../../api/catalogoService";
import { obtenerListas } from "../../api/listaService";
import { obtenerGrupos } from "../../api/grupoService";
import { obtenerListasPersonales } from "../../api/listasPersonalizadasService";
import { useAuth } from "../auth";
import { BibliotecaContexto } from "./contexto";
import { PERFIL_INICIAL, PREFERENCIAS_INICIALES, claveDe } from "./constantes";
import { borrarCache, guardarCache, leerCache } from "./persistencia";
import { deBackendAEntrada, deBackendAGrupo } from "./mapeadores";
import { useEntradas } from "./useEntradas";
import { useGrupos } from "./useGrupos";
import { useListasPersonales } from "./useListasPersonales";
import type { BibliotecaCtx, Entrada, Grupo, Perfil, Preferencias } from "./tipos";

// ─── Estado global de la biblioteca personal ─────────────────────────────────
// Un único provider para toda la app (main.tsx). Antes había uno en el layout público
// y otro en el panel: cada uno cargaba su propia copia y no compartían estado.
//
// Se sincroniza solo con la sesión:
//   - al iniciar sesión (o cambiar de usuario) carga listas y grupos del backend;
//   - al cerrar sesión vacía el estado y borra la caché local, para que el siguiente
//     usuario del navegador no vea la biblioteca del anterior.

export function BibliotecaProvider({ children }: { children: ReactNode }) {
  const { usuario, cargando: cargandoSesion } = useAuth();
  const [inicial] = useState(leerCache);

  const [perfil, setPerfilEstado] = useState<Perfil>(inicial.perfil);
  const [preferencias, setPreferenciasEstado] = useState<Preferencias>(inicial.preferencias);

  // useGrupos necesita poder resincronizar, y la sincronización necesita los setters de
  // ambos hooks: se rompe el ciclo con una referencia estable.
  const sincronizarRef = useRef<() => Promise<void>>(async () => {});
  const resincronizar = useCallback(() => sincronizarRef.current(), []);

  const { entradas, setEntradas, agregar, quitar, actualizar, reordenar } = useEntradas(inicial.entradas);
  const {
    grupos, setGrupos, crearGrupo, actualizarGrupo, eliminarGrupo, subirPortadaGrupo,
    crearListaGrupo, actualizarListaGrupo, eliminarListaGrupo,
    agregarItemGrupo, eliminarItemGrupo, reordenarItemsGrupo,
  } = useGrupos(inicial.grupos, entradas, resincronizar);
  const {
    listasPersonales, setListasPersonales, crearListaPersonal, actualizarListaPersonal,
    eliminarListaPersonal, agregarAListaPersonal, quitarDeListaPersonal, reordenarListaPersonal,
  } = useListasPersonales(inicial.listasPersonales, resincronizar);

  /** Cargar listas, grupos y listas personalizadas del backend y reemplazar el estado local */
  const sincronizarConBackend = useCallback(async () => {
    try {
      const [listas, gruposBackend, personales] = await Promise.all([
        obtenerListas(),
        obtenerGrupos(),
        // Si solo fallan las listas personalizadas, la biblioteca y los grupos se cargan igual
        obtenerListasPersonales().catch(() => null),
      ]);
      setEntradas(listas.map(deBackendAEntrada));
      setGrupos(gruposBackend.map(deBackendAGrupo));
      if (personales) setListasPersonales(personales);
    } catch {
      console.warn("No se pudo sincronizar con el backend, usando caché local");
    }
  }, [setEntradas, setGrupos, setListasPersonales]);

  useEffect(() => {
    sincronizarRef.current = sincronizarConBackend;
  }, [sincronizarConBackend]);

  // ── Sincronización con la sesión ──────────────────────────────────────────
  const usuarioId = usuario?.id ?? null;

  useEffect(() => {
    if (usuarioId) {
      void sincronizarConBackend();
    } else if (!cargandoSesion) {
      // Sin sesión: nada que mostrar y nada que guardar
      setEntradas([]);
      setGrupos([]);
      setListasPersonales([]);
      setPerfilEstado(PERFIL_INICIAL);
      setPreferenciasEstado(PREFERENCIAS_INICIALES);
      borrarCache();
    }
  }, [usuarioId, cargandoSesion, sincronizarConBackend, setEntradas, setGrupos, setListasPersonales]);

  // Perfil y preferencias vienen del usuario autenticado
  useEffect(() => {
    if (!usuario) return;
    setPerfilEstado({ nombre: usuario.nombre, correo: usuario.correo, avatar: usuario.avatar ?? "" });
    const p = usuario.preferencias;
    if (p) {
      setPreferenciasEstado({
        sfw: p.sfw,
        notifNoticias: p.notifNoticias ?? PREFERENCIAS_INICIALES.notifNoticias,
        correoNoticias: p.correoNoticias ?? PREFERENCIAS_INICIALES.correoNoticias,
      });
    }
  }, [usuario]);

  // Caché offline (solo con sesión iniciada)
  useEffect(() => {
    if (usuarioId) guardarCache({ entradas, grupos, listasPersonales, perfil, preferencias });
  }, [usuarioId, entradas, grupos, listasPersonales, perfil, preferencias]);

  // ── Acciones simples ──────────────────────────────────────────────────────
  const clave = useCallback((medio: Medio, id: number) => claveDe(medio, id), []);

  const enBiblioteca = useCallback(
    (medio: Medio, id: number) => entradas.find(e => e.medio === medio && e.id === id),
    [entradas],
  );

  const setPerfil = useCallback((p: Partial<Perfil>) => {
    setPerfilEstado(prev => ({ ...prev, ...p }));
  }, []);

  const setPreferencias = useCallback((p: Partial<Preferencias>) => {
    setPreferenciasEstado(prev => ({ ...prev, ...p }));
  }, []);

  const reemplazarTodo = useCallback((datos: { entradas?: Entrada[]; grupos?: Grupo[] }) => {
    if (datos.entradas) setEntradas(datos.entradas);
    if (datos.grupos) setGrupos(datos.grupos);
  }, [setEntradas, setGrupos]);

  const valor = useMemo<BibliotecaCtx>(() => ({
    entradas,
    grupos,
    perfil,
    preferencias,
    clave,
    enBiblioteca,
    agregar,
    quitar,
    actualizar,
    reordenar,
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
    listasPersonales,
    crearListaPersonal,
    actualizarListaPersonal,
    eliminarListaPersonal,
    agregarAListaPersonal,
    quitarDeListaPersonal,
    reordenarListaPersonal,
    setPerfil,
    setPreferencias,
    sincronizarConBackend,
    reemplazarTodo,
  }), [
    entradas, grupos, perfil, preferencias, clave, enBiblioteca,
    agregar, quitar, actualizar, reordenar,
    crearGrupo, actualizarGrupo, eliminarGrupo, subirPortadaGrupo,
    crearListaGrupo, actualizarListaGrupo, eliminarListaGrupo,
    agregarItemGrupo, eliminarItemGrupo, reordenarItemsGrupo,
    listasPersonales, crearListaPersonal, actualizarListaPersonal, eliminarListaPersonal,
    agregarAListaPersonal, quitarDeListaPersonal, reordenarListaPersonal,
    setPerfil, setPreferencias, sincronizarConBackend, reemplazarTodo,
  ]);

  return <BibliotecaContexto.Provider value={valor}>{children}</BibliotecaContexto.Provider>;
}
